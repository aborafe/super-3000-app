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
import { useAuthStore } from '@/src/store/authStore';
import { useOrdersStore } from '@/src/store/orders.store';
import { Order } from '@/src/types/order';
import { formatCurrency, formatDate } from '@/src/utils/format';

export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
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
      if (!id || !token || !isHydrated) {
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
    [getOrderById, id, isHydrated, token],
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadOrder() {
      if (!id || !token || !isHydrated) {
        setOrder(null);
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
  }, [getOrderById, id, isHydrated, token]);

  useRealtimeRefresh(() => refreshOrder(true), {
    enabled: Boolean(id && isHydrated && token),
    intervalMs: APP_CONFIG.liveSyncIntervalMs,
  });

  const totalUnits = useMemo(
    () => order?.items.reduce((acc, item) => acc + item.quantity, 0) ?? 0,
    [order],
  );
  const hiddenAmountLabel = t('orderCard.hiddenAmount');
  const contactEntries = useMemo(() => {
    if (!order) {
      return [];
    }

    return [
      { label: t('orderDetails.contactName'), value: order.contact.name },
      { label: t('orderDetails.contactPhone'), value: order.contact.phone },
      { label: t('orderDetails.contactWhatsapp'), value: order.contact.whatsapp },
      { label: t('orderDetails.contactEmail'), value: order.contact.email },
      { label: t('orderDetails.contactCity'), value: order.contact.city },
      { label: t('orderDetails.contactAddress'), value: order.contact.address },
      { label: t('orderDetails.contactNotes'), value: order.contact.notes },
    ].filter((entry) => Boolean(entry.value && entry.value.trim().length > 0));
  }, [order, t]);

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
        <EmptyState
          icon="clipboard-remove-outline"
          title={t('orderDetails.notFoundTitle')}
          message={t('orderDetails.notFoundMessage')}
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll>
      <Pressable onPress={handleBack} style={styles.backButton}>
        <Text style={styles.backLabel}>{isArabic ? `→ ${t('orderDetails.back')}` : `← ${t('orderDetails.back')}`}</Text>
      </Pressable>

      <ScreenTitle title={order.orderNumber} subtitle={formatDate(order.createdAt)} />

      <View style={styles.card}>
        <View style={styles.headerRow}>
          <Text style={styles.label}>{t('orderDetails.status')}</Text>
          <StatusBadge status={order.status} />
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('orderDetails.totalUnits')}</Text>
          <Text style={styles.value}>{totalUnits}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('orderDetails.totalAmount')}</Text>
          <Text style={styles.value}>
            {canViewPrices ? formatCurrency(order.totalAmount, order.currency) : hiddenAmountLabel}
          </Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{t('orderDetails.invoiceTitle')}</Text>
        <View style={styles.row}>
          <Text style={styles.label}>{t('orderDetails.subtotal')}</Text>
          <Text style={styles.value}>
            {canViewPrices ? formatCurrency(order.invoice.subtotal, order.currency) : hiddenAmountLabel}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('orderDetails.deliveryFee')}</Text>
          <Text style={styles.value}>
            {canViewPrices ? formatCurrency(order.invoice.deliveryFee, order.currency) : hiddenAmountLabel}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('orderDetails.discount')}</Text>
          <Text style={styles.value}>
            {canViewPrices ? formatCurrency(order.invoice.discount, order.currency) : hiddenAmountLabel}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('orderDetails.adjustments')}</Text>
          <Text style={styles.value}>
            {canViewPrices ? formatCurrency(order.invoice.adjustmentsTotal, order.currency) : hiddenAmountLabel}
          </Text>
        </View>
        <View style={[styles.row, styles.totalRow]}>
          <Text style={[styles.label, styles.totalLabel]}>{t('orderDetails.grandTotal')}</Text>
          <Text style={[styles.value, styles.totalValue]}>
            {canViewPrices ? formatCurrency(order.invoice.total, order.currency) : hiddenAmountLabel}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('orderDetails.paidAmount')}</Text>
          <Text style={styles.value}>
            {canViewPrices ? formatCurrency(order.invoice.paidAmount, order.currency) : hiddenAmountLabel}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>{t('orderDetails.dueAmount')}</Text>
          <Text style={styles.value}>
            {canViewPrices ? formatCurrency(order.invoice.dueAmount, order.currency) : hiddenAmountLabel}
          </Text>
        </View>
      </View>

      {order.payments.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t('orderDetails.paymentHistory')}</Text>
          {order.payments.map((payment) => (
            <View key={payment.id} style={styles.paymentRow}>
              <Text style={styles.paymentAmount}>
                {canViewPrices ? formatCurrency(payment.amount, order.currency) : hiddenAmountLabel}
              </Text>
              <Text style={styles.paymentMeta}>
                {payment.paidAt ? formatDate(payment.paidAt) : t('orderDetails.noValue')}
              </Text>
              <Text style={styles.paymentMeta}>
                {toStatusLine(payment.method, payment.status)}
              </Text>
            </View>
          ))}
        </View>
      ) : null}

      {contactEntries.length > 0 ? (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t('orderDetails.contactSnapshot')}</Text>
          {contactEntries.map((entry) => (
            <View key={entry.label} style={styles.contactRow}>
              <Text style={styles.label}>{entry.label}</Text>
              <Text style={styles.contactValue}>{entry.value}</Text>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>{t('orderDetails.items')}</Text>
        {order.items.map((item) => (
          <View key={`${item.productId}-${item.sku}`} style={styles.itemRow}>
            <View style={styles.itemMeta}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemSku}>{item.sku}</Text>
            </View>
            <View style={styles.itemValue}>
              <Text style={styles.qty}>{item.quantity}x</Text>
              {canViewPrices ? (
                <>
                  <Text style={styles.price}>{formatCurrency(item.selectedPrice, order.currency)}</Text>
                  <Text style={styles.lineTotal}>
                    {formatCurrency(item.selectedPrice * item.quantity, order.currency)}
                  </Text>
                </>
              ) : (
                <Text style={styles.priceMuted}>{hiddenAmountLabel}</Text>
              )}
            </View>
          </View>
        ))}
      </View>
    </AppScreen>
  );
}

function toStatusLine(method?: string, status?: string): string {
  const methodText = method?.trim().length ? method.trim().toUpperCase() : null;
  const statusText = status?.trim().length ? status.trim().toUpperCase() : null;

  if (methodText && statusText) {
    return `${methodText} | ${statusText}`;
  }
  if (methodText) {
    return methodText;
  }
  if (statusText) {
    return statusText;
  }
  return '-';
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
  totalRow: {
    marginTop: theme.spacing.md,
    paddingTop: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(125, 184, 255, 0.18)',
  },
  label: {
    ...theme.text.muted,
  },
  totalLabel: {
    color: theme.colors.textPrimary,
  },
  value: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
  },
  totalValue: {
    color: theme.colors.accent,
  },
  sectionTitle: {
    ...theme.text.sectionTitle,
    marginBottom: theme.spacing.sm,
  },
  paymentRow: {
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(125, 184, 255, 0.12)',
  },
  paymentAmount: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.bodyLg,
  },
  paymentMeta: {
    ...theme.text.muted,
    marginTop: 2,
  },
  contactRow: {
    marginTop: theme.spacing.sm,
  },
  contactValue: {
    fontFamily: theme.typography.body,
    color: theme.colors.textPrimary,
    marginTop: 2,
    lineHeight: 20,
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
  lineTotal: {
    fontFamily: theme.typography.body,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.bodySm,
    marginTop: 2,
  },
  priceMuted: {
    fontFamily: theme.typography.body,
    color: '#E7CA7B',
    marginTop: 2,
  },
});
