import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { AppNotification, RemoteNotificationInput } from '@/src/types/notification';
import {
  parseOrderIdFromNotificationData,
  parseRouteFromNotificationData,
  pickString,
  safeIsoDate,
  toOrderStatus,
} from '@/src/utils/notification';

const MAX_NOTIFICATIONS = 120;

function computeUnreadCount(items: AppNotification[]): number {
  return items.reduce((count, item) => (item.readAt ? count : count + 1), 0);
}

function sortByCreatedDesc(items: AppNotification[]): AppNotification[] {
  return [...items].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

function trimNotifications(items: AppNotification[]): AppNotification[] {
  return sortByCreatedDesc(items).slice(0, MAX_NOTIFICATIONS);
}

function isOrderStatusKind(typeValue?: string): boolean {
  if (!typeValue) {
    return false;
  }

  const normalized = typeValue.toLowerCase();
  return normalized.includes('order') && normalized.includes('status');
}

function isOrderPaymentKind(typeValue?: string): boolean {
  if (!typeValue) {
    return false;
  }

  const normalized = typeValue.toLowerCase();
  return normalized.includes('payment') && normalized.includes('order');
}

function toNumberValue(value: unknown): number | undefined {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : undefined;
}

function buildRemoteNotification(input: RemoteNotificationInput): AppNotification {
  const data = input.data;
  const orderId = parseOrderIdFromNotificationData(data);
  const orderNumber = pickString(data, ['order_no', 'orderNumber', 'order_number']);
  const nextStatus = toOrderStatus(data?.status ?? data?.next_status ?? data?.to_status ?? data?.to);
  const previousStatus = toOrderStatus(data?.previous_status ?? data?.from_status ?? data?.old_status ?? data?.from);
  const paymentAmount = toNumberValue(data?.payment_amount ?? data?.paymentAmount);
  const dueBefore = toNumberValue(data?.due_before ?? data?.dueBefore);
  const dueAfter = toNumberValue(data?.due_after ?? data?.dueAfter ?? data?.remaining_due ?? data?.due_amount);
  const route = parseRouteFromNotificationData(data);
  const requestedKind = pickString(data, ['type', 'notification_type'])?.toLowerCase();
  const kind = (
    isOrderStatusKind(requestedKind) || nextStatus
      ? 'order_status_changed'
      : isOrderPaymentKind(requestedKind)
        ? 'order_payment'
        : orderId
          ? 'new_order'
          : 'generic'
  ) satisfies AppNotification['kind'];

  return {
    id: input.id || `remote-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    title: input.title?.trim() || pickString(data, ['title']) || (kind === 'order_status_changed' ? 'Order status updated' : 'Notification'),
    body: input.body?.trim() || pickString(data, ['body', 'message']) || 'You have a new update.',
    createdAt: safeIsoDate(input.createdAt),
    readAt: null,
    orderId,
    orderNumber,
    previousStatus,
    nextStatus,
    paymentAmount,
    dueBefore,
    dueAfter,
    route,
  };
}

interface NotificationsState {
  items: AppNotification[];
  unreadCount: number;
  realtimeChannel: string | null;
  setSnapshot: (payload: { items: AppNotification[]; unreadCount?: number; realtimeChannel?: string | null }) => void;
  upsertNotification: (item: AppNotification) => void;
  ingestRemoteNotification: (input: RemoteNotificationInput) => string;
  setUnreadCount: (count: number) => void;
  setRealtimeChannel: (channel: string | null) => void;
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  reset: () => void;
}

interface NotificationsPersistedState {
  items: AppNotification[];
  unreadCount: number;
  realtimeChannel: string | null;
}

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set, get) => ({
      items: [],
      unreadCount: 0,
      realtimeChannel: null,
      setSnapshot(payload) {
        const nextItems = trimNotifications(payload.items);
        const hasRealtimeChannel = Object.prototype.hasOwnProperty.call(payload, 'realtimeChannel');
        set({
          items: nextItems,
          unreadCount:
            typeof payload.unreadCount === 'number' && Number.isFinite(payload.unreadCount)
              ? Math.max(0, payload.unreadCount)
              : computeUnreadCount(nextItems),
          realtimeChannel: hasRealtimeChannel ? payload.realtimeChannel ?? null : get().realtimeChannel,
        });
      },
      upsertNotification(item) {
        set((state) => {
          const existingIndex = state.items.findIndex((existing) => existing.id === item.id);
          const merged =
            existingIndex === -1
              ? [item, ...state.items]
              : state.items.map((existing, index) => (index === existingIndex ? { ...existing, ...item } : existing));

          const nextItems = trimNotifications(merged);
          return {
            items: nextItems,
            unreadCount: computeUnreadCount(nextItems),
          };
        });
      },
      ingestRemoteNotification(input) {
        const item = buildRemoteNotification(input);
        get().upsertNotification(item);
        return item.id;
      },
      setUnreadCount(count) {
        if (!Number.isFinite(count)) {
          return;
        }

        set({
          unreadCount: Math.max(0, Math.floor(count)),
        });
      },
      setRealtimeChannel(channel) {
        set({
          realtimeChannel: channel,
        });
      },
      markAsRead(notificationId) {
        const state = get();
        const target = state.items.find((item) => item.id === notificationId);
        if (!target || target.readAt) {
          return;
        }

        const readAt = new Date().toISOString();
        const nextItems = state.items.map((item) => (item.id === notificationId ? { ...item, readAt } : item));
        set({
          items: nextItems,
          unreadCount: computeUnreadCount(nextItems),
        });
      },
      markAllAsRead() {
        const state = get();
        if (state.unreadCount === 0) {
          return;
        }

        const readAt = new Date().toISOString();
        const nextItems = state.items.map((item) => (item.readAt ? item : { ...item, readAt }));
        set({
          items: nextItems,
          unreadCount: 0,
        });
      },
      reset() {
        set({
          items: [],
          unreadCount: 0,
          realtimeChannel: null,
        });
      },
    }),
    {
      name: 'super3000-notifications',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state): NotificationsPersistedState => ({
        items: state.items,
        unreadCount: state.unreadCount,
        realtimeChannel: state.realtimeChannel,
      }),
      merge: (persisted, current) => {
        const typed = (persisted as Partial<NotificationsPersistedState>) ?? {};
        const items = Array.isArray(typed.items) ? trimNotifications(typed.items) : current.items;
        const unreadCount =
          typeof typed.unreadCount === 'number' && Number.isFinite(typed.unreadCount)
            ? Math.max(0, typed.unreadCount)
            : computeUnreadCount(items);

        return {
          ...current,
          ...typed,
          items,
          unreadCount,
          realtimeChannel: typed.realtimeChannel ?? current.realtimeChannel,
        };
      },
    },
  ),
);
