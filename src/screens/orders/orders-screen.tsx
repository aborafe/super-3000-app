import { useCallback, useMemo } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { Card } from '@/src/components/Card';
import { AppScreen } from '@/src/components/layout/app-screen';
import { OrderCard } from '@/src/components/product/order-card';
import { EmptyState } from '@/src/components/ui/empty-state';
import { ScreenTitle } from '@/src/components/ui/screen-title';
import { SkeletonBlock } from '@/src/components/ui/skeleton-block';
import { APP_CONFIG } from '@/src/constants/config';
import { theme } from '@/src/constants/theme';
import { useApproval } from '@/src/hooks/use-approval';
import { useAdaptiveLayout } from '@/src/hooks/use-adaptive-layout';
import { useRealtimeRefresh } from '@/src/hooks/use-realtime-refresh';
import { useTranslation } from '@/src/i18n/use-translation';
import { useAuthStore } from '@/src/store/authStore';
import { useOrdersStore } from '@/src/store/orders.store';
import { formatCurrency } from '@/src/utils/format';

function OrdersSkeleton() {
  return (
    <View style={styles.skeletonWrap}>
      <SkeletonBlock height={theme.card.heights.order} style={styles.skeletonBlock} />
      <SkeletonBlock height={theme.card.heights.order} style={styles.skeletonBlock} />
      <SkeletonBlock height={theme.card.heights.order} style={styles.skeletonBlock} />
    </View>
  );
}

function SummaryItem({ label, value, danger = false }: { label: string; value: string; danger?: boolean }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text numberOfLines={1} style={[styles.summaryValue, danger ? styles.summaryValueDanger : undefined]}>
        {value}
      </Text>
    </View>
  );
}

export default function OrdersScreen() {
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const orders = useOrdersStore((state) => state.orders);
  const isLoading = useOrdersStore((state) => state.isLoading);
  const isPaging = useOrdersStore((state) => state.isPaging);
  const hasNextPage = useOrdersStore((state) => state.hasNextPage);
  const isRefreshing = useOrdersStore((state) => state.isRefreshing);
  const loadOrders = useOrdersStore((state) => state.loadOrders);
  const loadMoreOrders = useOrdersStore((state) => state.loadMoreOrders);
  const { canViewPrices } = useApproval();
  const { horizontalPadding, listBottomPadding } = useAdaptiveLayout();
  const { t } = useTranslation();

  const summary = useMemo(() => {
    const currency = orders[0]?.currency || 'EGP';
    const totalInvoicesValue = orders.reduce((sum, order) => {
      const invoiceTotal = Number(order.invoice.total);
      return sum + (Number.isFinite(invoiceTotal) ? invoiceTotal : order.totalAmount);
    }, 0);
    const debtValue = orders.reduce((sum, order) => sum + Math.max(0, Number(order.invoice.dueAmount) || 0), 0);

    return {
      ordersCount: orders.length,
      totalInvoicesValue,
      debtValue,
      currency,
    };
  }, [orders]);

  useRealtimeRefresh(() => loadOrders({ silent: true }), {
    enabled: Boolean(isHydrated && token),
    intervalMs: APP_CONFIG.liveSyncIntervalMs,
  });

  const onEndReached = useCallback(() => {
    if (!token || isLoading || isPaging || !hasNextPage) {
      return;
    }
    loadMoreOrders();
  }, [hasNextPage, isLoading, isPaging, loadMoreOrders, token]);

  return (
    <AppScreen style={styles.screen}>
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <OrderCard
            order={item}
            showAmount={canViewPrices}
            onPress={() =>
              router.push({
                pathname: '/order/[id]',
                params: { id: item.id },
              })
            }
          />
        )}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <ScreenTitle title={t('orders.title')} subtitle={t('orders.subtitle')} />
            <Card style={styles.summaryCard}>
              <SummaryItem label={t('orders.summaryCount')} value={`${summary.ordersCount}`} />
              <SummaryItem
                label={t('orders.summaryTotalValue')}
                value={canViewPrices ? formatCurrency(summary.totalInvoicesValue, summary.currency) : t('orderCard.hiddenAmount')}
              />
              <SummaryItem
                label={t('orders.summaryDebt')}
                value={canViewPrices ? formatCurrency(summary.debtValue, summary.currency) : t('orderCard.hiddenAmount')}
                danger={canViewPrices && summary.debtValue > 0}
              />
            </Card>
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <OrdersSkeleton />
          ) : (
            <EmptyState
              icon="clipboard-list-outline"
              title={t('orders.emptyTitle')}
              message={t('orders.emptyMessage')}
            />
          )
        }
        ListFooterComponent={isPaging ? <OrdersSkeleton /> : <View style={styles.footerSpace} />}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              if (!token) {
                return;
              }

              void loadOrders(true);
            }}
            tintColor={theme.colors.primaryLight}
            colors={[theme.colors.primaryLight]}
            progressBackgroundColor="rgba(8, 22, 43, 0.94)"
          />
        }
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: listBottomPadding }]}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.35}
        onEndReached={onEndReached}
        initialNumToRender={6}
        windowSize={10}
        removeClippedSubviews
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
  skeletonWrap: {
    gap: theme.spacing.sm,
  },
  skeletonBlock: {
    borderRadius: theme.radius.md,
  },
  footerSpace: {
    height: theme.spacing.xl + 48,
  },
  headerWrap: {
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  summaryCard: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
  },
  summaryItem: {
    flex: 1,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: 'rgba(123, 180, 255, 0.28)',
    backgroundColor: 'rgba(11, 32, 59, 0.68)',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    gap: 6,
  },
  summaryLabel: {
    fontFamily: theme.typography.body,
    color: '#B9CEE8',
    fontSize: 12,
  },
  summaryValue: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.bodyMd,
  },
  summaryValueDanger: {
    color: '#FCA5A5',
  },
});
