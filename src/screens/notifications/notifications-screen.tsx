import { useCallback, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';

import { AppScreen } from '@/src/components/layout/app-screen';
import { EmptyState } from '@/src/components/ui/empty-state';
import { ScreenTitle } from '@/src/components/ui/screen-title';
import { theme } from '@/src/constants/theme';
import { useAdaptiveLayout } from '@/src/hooks/use-adaptive-layout';
import { useTranslation } from '@/src/i18n/use-translation';
import { markAllAsRead as markAllAsReadRemote, markNotificationAsRead } from '@/src/services/notification.service';
import { useNotificationsStore } from '@/src/store/notifications.store';
import { AppNotification } from '@/src/types/notification';
import { OrderStatus } from '@/src/types/order';
import { formatCurrency } from '@/src/utils/format';

function formatNotificationDate(value: string, locale: string): string {
  const date = new Date(value);
  return date.toLocaleString(locale, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function statusLabel(status: OrderStatus, t: ReturnType<typeof useTranslation>['t']): string {
  if (status === 'pending') {
    return t('status.pending');
  }
  if (status === 'approved') {
    return t('status.approved');
  }
  if (status === 'shipped') {
    return t('status.shipped');
  }
  if (status === 'completed') {
    return t('status.delivered');
  }
  return t('status.cancelled');
}

function resolveNotificationTitle(item: AppNotification, t: ReturnType<typeof useTranslation>['t']): string {
  if (item.kind === 'order_status_changed') {
    return t('notifications.orderStatusTitle');
  }

  if (item.kind === 'order_payment') {
    return t('notifications.orderPaymentTitle');
  }

  return item.title || t('notifications.defaultTitle');
}

function resolveNotificationBody(item: AppNotification, t: ReturnType<typeof useTranslation>['t']): string {
  if (item.kind === 'order_status_changed' && item.nextStatus) {
    const orderNumber = item.orderNumber || `#${item.orderId ?? ''}`;
    if (item.previousStatus) {
      return t('notifications.orderStatusBodyFromTo', {
        orderNumber,
        fromStatus: statusLabel(item.previousStatus, t),
        toStatus: statusLabel(item.nextStatus, t),
      });
    }

    return t('notifications.orderStatusBodyTo', {
      orderNumber,
      toStatus: statusLabel(item.nextStatus, t),
    });
  }

  if (item.kind === 'order_payment') {
    const amount = typeof item.paymentAmount === 'number' ? formatCurrency(item.paymentAmount) : null;
    const remainingDue = typeof item.dueAfter === 'number' ? formatCurrency(item.dueAfter) : null;
    const orderNumber = item.orderNumber || (item.orderId ? `#${item.orderId}` : null);
    if (amount && orderNumber) {
      if (remainingDue && item.dueAfter && item.dueAfter > 0) {
        return t('notifications.orderPaymentBodyPartial', {
          amount,
          orderNumber,
          due: remainingDue,
        });
      }

      return t('notifications.orderPaymentBodyFull', {
        amount,
        orderNumber,
      });
    }

    return item.body || t('notifications.defaultBody');
  }

  return item.body || t('notifications.defaultBody');
}

export default function NotificationsScreen() {
  const items = useNotificationsStore((state) => state.items);
  const unreadCount = useNotificationsStore((state) => state.unreadCount);
  const markAsRead = useNotificationsStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationsStore((state) => state.markAllAsRead);
  const { horizontalPadding, listBottomPadding } = useAdaptiveLayout();
  const { isArabic, t } = useTranslation();

  useFocusEffect(
    useCallback(() => {
      if (unreadCount === 0) {
        return;
      }

      markAllAsRead();
      void markAllAsReadRemote().catch(() => {
        // Local read state remains applied even if sync request fails.
      });
    }, [markAllAsRead, unreadCount]),
  );

  const onOpenNotification = useCallback(
    (item: AppNotification) => {
      markAsRead(item.id);
      void markNotificationAsRead(item.id).catch(() => {
        // Local read state remains applied even if sync request fails.
      });

      if (item.orderId) {
        router.push({
          pathname: '/order/[id]',
          params: { id: item.orderId },
        });
        return;
      }

      if (item.route) {
        router.push(item.route as never);
      }
    },
    [markAsRead],
  );

  const listHeader = useMemo(
    () => (
      <ScreenTitle
        title={t('notifications.title')}
        subtitle={t('notifications.subtitle')}
        rightNode={
          unreadCount > 0 ? (
            <Pressable onPress={markAllAsRead} style={styles.markAllButton}>
              <Text style={styles.markAllText}>{t('notifications.markAllRead')}</Text>
            </Pressable>
          ) : undefined
        }
      />
    ),
    [markAllAsRead, t, unreadCount],
  );

  return (
    <AppScreen style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable
            style={[styles.card, !item.readAt ? styles.cardUnread : undefined]}
            onPress={() => onOpenNotification(item)}>
            <View style={styles.cardTopRow}>
              <View style={styles.iconWrap}>
                <MaterialCommunityIcons
                  name={
                    item.kind === 'order_status_changed'
                      ? 'truck-fast-outline'
                      : item.kind === 'order_payment'
                        ? 'cash-multiple'
                        : 'bell-outline'
                  }
                  size={20}
                  color={theme.colors.primaryLight}
                />
              </View>
              <View style={styles.grow}>
                <Text style={styles.title}>{resolveNotificationTitle(item, t)}</Text>
                <Text style={styles.body}>{resolveNotificationBody(item, t)}</Text>
                <Text style={styles.date}>{formatNotificationDate(item.createdAt, isArabic ? 'ar-EG' : 'en-US')}</Text>
              </View>
            </View>
            {!item.readAt ? <View style={styles.unreadDot} /> : null}
          </Pressable>
        )}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          <EmptyState
            icon="bell-off-outline"
            title={t('notifications.emptyTitle')}
            message={t('notifications.emptyMessage')}
          />
        }
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: listBottomPadding }]}
        showsVerticalScrollIndicator={false}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
  },
  content: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xl + 112,
    flexGrow: 1,
  },
  markAllButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6,
    backgroundColor: 'rgba(25, 50, 95, 0.65)',
  },
  markAllText: {
    fontFamily: theme.typography.body,
    fontSize: theme.typography.bodySm,
    color: theme.colors.primaryLight,
  },
  card: {
    ...theme.card.surface,
    padding: theme.card.padding.normal,
    marginBottom: theme.spacing.sm,
    position: 'relative',
  },
  cardUnread: {
    borderColor: 'rgba(135, 197, 255, 0.58)',
    backgroundColor: 'rgba(22, 47, 86, 0.82)',
  },
  cardTopRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: 'rgba(12, 32, 64, 0.72)',
  },
  grow: {
    flex: 1,
  },
  title: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.bodyMd,
  },
  body: {
    ...theme.text.muted,
    marginTop: 6,
    lineHeight: 20,
    color: '#D9E8FF',
  },
  date: {
    ...theme.text.muted,
    marginTop: 8,
    fontSize: theme.typography.bodySm,
  },
  unreadDot: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 9,
    height: 9,
    borderRadius: theme.radius.pill,
    backgroundColor: '#F59E0B',
  },
});
