import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppScreen } from '@/src/components/layout/app-screen';
import { EmptyState } from '@/src/components/ui/empty-state';
import { ScreenTitle } from '@/src/components/ui/screen-title';
import { SkeletonBlock } from '@/src/components/ui/skeleton-block';
import { StatusBadge } from '@/src/components/ui/status-badge';
import { APP_CONFIG } from '@/src/constants/config';
import { theme } from '@/src/constants/theme';
import { useApproval } from '@/src/hooks/use-approval';
import { useRealtimeRefresh } from '@/src/hooks/use-realtime-refresh';
import { useTranslation } from '@/src/i18n/use-translation';
import { useOrdersStore } from '@/src/store/orders.store';
import { Order } from '@/src/types/order';
import { formatCurrency, formatDate } from '@/src/utils/format';

export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const getOrderById = useOrdersStore((state) => state.getOrderById);
  const { canViewPrices } = useApproval();
  const { isArabic, t } = useTranslation();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isMountedRef = useRef(true);
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)');
  }, []);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const refreshOrder = useCallback(
    async (forceRefresh: boolean) => {
      if (!id) {
        if (isMountedRef.current) {
          setIsLoading(false);
        }
        return;
      }

      const response = await getOrderById(id, undefined, forceRefresh);
      if (isMountedRef.current) {
        setOrder(response);
        setIsLoading(false);
      }
    },
    [getOrderById, id],
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadOrder() {
      if (!id) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      const response = await getOrderById(id, controller.signal, true);
      if (!active) {
        return;
      }
      setOrder(response);
      setIsLoading(false);
    }

    loadOrder();

    return () => {
      active = false;
      controller.abort();
    };
  }, [getOrderById, id]);

  useRealtimeRefresh(() => refreshOrder(true), {
    enabled: Boolean(id),
    intervalMs: APP_CONFIG.liveSyncIntervalMs,
  });

  const totalUnits = useMemo(
    () => order?.items.reduce((acc, item) => acc + item.quantity, 0) ?? 0,
    [order],
  );

  if (isLoading) {
    return (
      <AppScreen>
        <SkeletonBlock height={120} style={styles.skeleton} />
        <SkeletonBlock height={200} style={styles.skeleton} />
      </AppScreen>
    );
  }

  if (!order) {
    return (
      <AppScreen>
        <EmptyState icon="clipboard-remove-outline" title="Order not found" message="Unable to load order details." />
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll>
      <Pressable onPress={handleBack} style={styles.backButton}>
        <Text style={styles.backLabel}>{isArabic ? '→ رجوع' : '← Back'}</Text>
      </Pressable>

      <ScreenTitle title={order.orderNumber} subtitle={formatDate(order.createdAt)} />

      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.label}>Status</Text>
          <StatusBadge status={order.status} />
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Total units</Text>
          <Text style={styles.value}>{totalUnits}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Total amount</Text>
          <Text style={styles.value}>
            {canViewPrices ? formatCurrency(order.totalAmount, order.currency) : t('orderCard.hiddenAmount')}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Items</Text>
        {order.items.map((item) => (
          <View key={`${item.productId}-${item.sku}`} style={styles.itemRow}>
            <View style={styles.itemMeta}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemSku}>{item.sku}</Text>
            </View>
            <View style={styles.itemValue}>
              <Text style={styles.qty}>{item.quantity}x</Text>
              {canViewPrices ? (
                <Text style={styles.price}>{formatCurrency(item.selectedPrice, order.currency)}</Text>
              ) : (
                <Text style={styles.priceMuted}>Hidden</Text>
              )}
            </View>
          </View>
        ))}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    borderRadius: theme.radius.md,
    marginBottom: theme.spacing.md,
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  backLabel: {
    fontFamily: theme.typography.body,
    color: theme.colors.primaryLight,
  },
  card: {
    ...theme.card.surface,
    padding: theme.card.padding.normal,
    marginBottom: theme.spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  label: {
    ...theme.text.muted,
  },
  value: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
  },
  sectionTitle: {
    ...theme.text.sectionTitle,
    marginBottom: theme.spacing.sm,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(125, 184, 255, 0.12)',
  },
  itemMeta: {
    flex: 1,
    paddingRight: theme.spacing.sm,
  },
  itemName: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
  },
  itemSku: {
    ...theme.text.muted,
    marginTop: 2,
  },
  itemValue: {
    alignItems: 'flex-end',
  },
  qty: {
    fontFamily: theme.typography.body,
    color: theme.colors.textSecondary,
  },
  price: {
    fontFamily: theme.typography.heading,
    color: theme.colors.accent,
    marginTop: 2,
  },
  priceMuted: {
    fontFamily: theme.typography.body,
    color: '#E7CA7B',
    marginTop: 2,
  },
});
