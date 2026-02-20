import { StyleSheet, Text, View } from 'react-native';

import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { TierPrice } from '@/src/types/product';
import { formatCurrency } from '@/src/utils/format';

interface TierPricingTableProps {
  tiers: TierPrice[];
  approved?: boolean;
}

export function TierPricingTable({ tiers }: TierPricingTableProps) {
  const { t } = useTranslation();

  return (
    <View style={styles.table}>
      <View style={styles.headerRow}>
        <Text style={styles.headerText}>{t('tierPricing.minQty')}</Text>
        <Text style={styles.headerText}>{t('tierPricing.unitPrice')}</Text>
      </View>
      {tiers.map((tier, index) => (
        <View key={`${tier.minQty}`} style={[styles.row, index === tiers.length - 1 ? styles.lastRow : undefined]}>
          <Text style={styles.minQty}>{tier.minQty}+</Text>
          <Text style={styles.price}>{formatCurrency(tier.unitPrice)}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    overflow: 'hidden',
    backgroundColor: 'rgba(9, 23, 42, 0.7)',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: 'rgba(79, 163, 247, 0.12)',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerText: {
    fontFamily: theme.typography.heading,
    fontSize: theme.typography.bodySm,
    color: theme.colors.textPrimary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(41, 65, 110, 0.6)',
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  minQty: {
    ...theme.text.body,
  },
  price: {
    fontFamily: theme.typography.heading,
    color: theme.colors.accent,
    fontSize: theme.typography.bodyMd,
  },
});
