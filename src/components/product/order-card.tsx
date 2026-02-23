import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StatusBadge } from '@/src/components/ui/status-badge';
import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { Order } from '@/src/types/order';
import { formatCurrency, formatDate } from '@/src/utils/format';

interface OrderCardProps {
  order: Order;
  showAmount: boolean;
  onPress?: () => void;
}

export function OrderCard({ order, showAmount, onPress }: OrderCardProps) {
  const itemsCount = order.items.reduce((total, item) => total + item.quantity, 0);
  const dueAmount = Math.max(0, Number(order.invoice.dueAmount) || 0);
  const { t } = useTranslation();

  return (
    <Pressable style={styles.card} onPress={onPress} disabled={!onPress}>
      <View style={styles.topRow}>
        <View>
          <Text style={styles.orderNumber}>{order.orderNumber}</Text>
          <Text style={styles.date}>{formatDate(order.createdAt)}</Text>
        </View>
        <StatusBadge status={order.status} />
      </View>
      <Text style={styles.meta}>{t('orderCard.meta', { units: itemsCount, skus: order.items.length })}</Text>
      {showAmount ? (
        <View style={styles.amountWrap}>
          <Text style={styles.total}>{formatCurrency(order.totalAmount, order.currency)}</Text>
          <View style={styles.dueRow}>
            <Text style={styles.dueLabel}>{t('orderCard.dueAmount')}</Text>
            <Text style={[styles.dueValue, dueAmount > 0 ? styles.dueOutstanding : styles.dueSettled]}>
              {formatCurrency(dueAmount, order.currency)}
            </Text>
          </View>
        </View>
      ) : (
        <Text style={styles.hiddenAmount}>{t('orderCard.hiddenAmount')}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...theme.card.surface,
    minHeight: theme.card.heights.order,
    padding: theme.card.padding.normal,
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  orderNumber: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.bodyLg,
  },
  date: {
    ...theme.text.muted,
    marginTop: 2,
  },
  meta: {
    ...theme.text.body,
    color: '#D3E0F5',
  },
  total: {
    fontFamily: theme.typography.heading,
    color: theme.colors.accent,
    fontSize: theme.typography.h2,
    marginTop: 4,
  },
  amountWrap: {
    gap: 2,
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  dueLabel: {
    ...theme.text.muted,
    color: '#C8DAF4',
  },
  dueValue: {
    fontFamily: theme.typography.heading,
    fontSize: theme.typography.bodyMd,
  },
  dueOutstanding: {
    color: '#FCA5A5',
  },
  dueSettled: {
    color: '#86EFAC',
  },
  hiddenAmount: {
    fontFamily: theme.typography.body,
    color: '#E7CA7B',
    fontSize: theme.typography.bodySm,
    marginTop: 4,
  },
});
