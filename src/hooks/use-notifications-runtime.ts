import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';

import { APP_CONFIG } from '@/src/constants/config';
import { registerPushToken } from '@/src/services/auth';
import { fetchNotificationsSnapshot, fetchUnreadCount, buildNotificationFromRealtimePayload } from '@/src/services/notification.service';
import { useAuthStore } from '@/src/store/authStore';
import { useNotificationsStore } from '@/src/store/notifications.store';
import { parseOrderIdFromNotificationData, parseRouteFromNotificationData } from '@/src/utils/notification';

interface PusherChannelLike {
  name: string;
  bind_global: (callback: (eventName: string, data: unknown) => void) => void;
}

interface PusherLike {
  subscribe: (channelName: string) => PusherChannelLike;
  unsubscribe: (channelName: string) => void;
  disconnect: () => void;
}

function resolveChannelCandidates(channel: string): string[] {
  const normalized = channel.trim();
  if (!normalized) {
    return [];
  }

  if (normalized.startsWith('private-') || normalized.startsWith('presence-')) {
    return [normalized];
  }

  // Backend usually returns "customer.11" while Pusher protocol expects "private-customer.11".
  return [`private-${normalized}`, normalized];
}

export function useNotificationsRuntime() {
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const pushToken = useAuthStore((state) => state.pushToken);
  const realtimeChannel = useNotificationsStore((state) => state.realtimeChannel);
  const setSnapshot = useNotificationsStore((state) => state.setSnapshot);
  const upsertNotification = useNotificationsStore((state) => state.upsertNotification);
  const ingestRemoteNotification = useNotificationsStore((state) => state.ingestRemoteNotification);
  const markAsRead = useNotificationsStore((state) => state.markAsRead);
  const refreshInFlightRef = useRef(false);
  const pushSyncInFlightRef = useRef(false);
  const pusherRef = useRef<PusherLike | null>(null);
  const subscribedChannelsRef = useRef<string[]>([]);
  const isExpoGo = Constants.appOwnership === 'expo';

  const canConnectRealtime = useMemo(
    () => Boolean(APP_CONFIG.realtime.enabled && APP_CONFIG.realtime.appKey && APP_CONFIG.realtime.authEndpoint),
    [],
  );

  const refreshNotifications = useCallback(async () => {
    if (!token || refreshInFlightRef.current) {
      return;
    }

    refreshInFlightRef.current = true;
    try {
      const [notificationsResult, unreadResult] = await Promise.all([
        fetchNotificationsSnapshot(),
        fetchUnreadCount(),
      ]);

      setSnapshot({
        items: notificationsResult.data.items,
        unreadCount: unreadResult.data.count,
        realtimeChannel: notificationsResult.data.realtimeChannel,
      });
    } catch {
      // Keep runtime resilient if notifications endpoint is temporarily unavailable.
    } finally {
      refreshInFlightRef.current = false;
    }
  }, [setSnapshot, token]);

  useEffect(() => {
    if (!isHydrated || !token || isExpoGo) {
      return undefined;
    }

    void refreshNotifications();
    const timer = setInterval(() => {
      void refreshNotifications();
    }, APP_CONFIG.liveSyncIntervalMs);

    return () => {
      clearInterval(timer);
    };
  }, [isExpoGo, isHydrated, refreshNotifications, token]);

  useEffect(() => {
    if (!isHydrated || !token || !pushToken || pushSyncInFlightRef.current) {
      return;
    }

    pushSyncInFlightRef.current = true;

    void registerPushToken(pushToken)
      .catch(() => {
        // Token sync is best-effort; app keeps working if backend is temporarily unavailable.
      })
      .finally(() => {
        pushSyncInFlightRef.current = false;
      });
  }, [isHydrated, pushToken, token]);

  useEffect(() => {
    if (!isHydrated || !token || isExpoGo) {
      return undefined;
    }

    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        void refreshNotifications();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [isExpoGo, isHydrated, refreshNotifications, token]);

  useEffect(() => {
    if (!isHydrated || !token || !canConnectRealtime || !realtimeChannel) {
      return undefined;
    }

    const activeChannel = realtimeChannel;
    let mounted = true;

    async function connectRealtime() {
      try {
        const PusherModule = await import('pusher-js/react-native');
        if (!mounted) {
          return;
        }

        const PusherConstructor = PusherModule.default;
        const options: Record<string, unknown> = {
          authEndpoint: APP_CONFIG.realtime.authEndpoint,
          auth: {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: 'application/json',
            },
          },
          forceTLS: APP_CONFIG.realtime.forceTLS,
          enabledTransports: ['ws', 'wss'],
        };

        if (APP_CONFIG.realtime.cluster) {
          options.cluster = APP_CONFIG.realtime.cluster;
        }

        if (APP_CONFIG.realtime.host) {
          options.wsHost = APP_CONFIG.realtime.host;
          if (APP_CONFIG.realtime.port) {
            options.wsPort = APP_CONFIG.realtime.port;
            options.wssPort = APP_CONFIG.realtime.port;
          }
        }

        const pusher = new PusherConstructor(APP_CONFIG.realtime.appKey, options as any) as unknown as PusherLike;
        pusherRef.current = pusher;

        const channels = resolveChannelCandidates(activeChannel);
        subscribedChannelsRef.current = channels;

        channels.forEach((channelName) => {
          const subscription = pusher.subscribe(channelName);
          subscription.bind_global((eventName: string, payload: unknown) => {
            const item = buildNotificationFromRealtimePayload(payload, eventName);
            if (!item) {
              return;
            }

            upsertNotification(item);
          });
        });
      } catch {
        // Realtime remains optional; polling still keeps notifications in sync.
      }
    }

    void connectRealtime();

    return () => {
      mounted = false;
      const pusher = pusherRef.current;
      if (pusher) {
        subscribedChannelsRef.current.forEach((channelName) => {
          try {
            pusher.unsubscribe(channelName);
          } catch {
            // Best effort cleanup.
          }
        });

        try {
          pusher.disconnect();
        } catch {
          // Best effort cleanup.
        }
      }

      pusherRef.current = null;
      subscribedChannelsRef.current = [];
    };
  }, [canConnectRealtime, isHydrated, realtimeChannel, token, upsertNotification]);

  useEffect(() => {
    if (!isHydrated || !token || isExpoGo) {
      return undefined;
    }

    let mounted = true;
    let receivedSubscription: { remove: () => void } | null = null;
    let responseSubscription: { remove: () => void } | null = null;

    async function bindPushListeners() {
      try {
        const Notifications = await import('expo-notifications');
        if (!mounted) {
          return;
        }

        Notifications.setNotificationHandler({
          handleNotification: async () => ({
            shouldShowAlert: true,
            shouldShowBanner: true,
            shouldShowList: true,
            shouldPlaySound: false,
            shouldSetBadge: false,
          }),
        });

        receivedSubscription = Notifications.addNotificationReceivedListener((event) => {
          const content = event.request.content;
          ingestRemoteNotification({
            id: event.request.identifier,
            title: content.title,
            body: content.body,
            data: content.data as Record<string, unknown>,
          });
        });

        responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
          const content = response.notification.request.content;
          const data = content.data as Record<string, unknown>;
          const notificationId = ingestRemoteNotification({
            id: response.notification.request.identifier,
            title: content.title,
            body: content.body,
            data,
          });
          markAsRead(notificationId);

          const orderId = parseOrderIdFromNotificationData(data);
          if (orderId) {
            router.push({
              pathname: '/order/[id]',
              params: { id: orderId },
            });
            return;
          }

          const route = parseRouteFromNotificationData(data);
          if (route) {
            router.push(route as never);
          }
        });
      } catch {
        // Push listeners are optional in environments where notifications are unavailable.
      }
    }

    void bindPushListeners();

    return () => {
      mounted = false;
      receivedSubscription?.remove();
      responseSubscription?.remove();
    };
  }, [ingestRemoteNotification, isExpoGo, isHydrated, markAsRead, token]);
}
