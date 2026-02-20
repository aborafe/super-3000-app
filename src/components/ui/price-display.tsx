import { StyleSheet, Text, View } from 'react-native';

import { theme } from '@/src/constants/theme';
import { formatCurrency } from '@/src/utils/format';

interface PriceDisplayProps {
  amount: number;
  approved?: boolean;
  unit?: string;
}

export function PriceDisplay({ amount, unit }: PriceDisplayProps) {
  return (
    <View style={styles.shell}>
      <Text style={styles.amount} numberOfLines={1}>
        {formatCurrency(amount)}
      </Text>
      {unit ? (
        <Text style={styles.unit} numberOfLines={1}>
          /{unit}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    flexShrink: 1,
    minWidth: 0,
  },
  amount: {
    fontFamily: theme.typography.heading,
    fontSize: 19,
    color: theme.colors.accent,
  },
  unit: {
    fontFamily: theme.typography.body,
    fontSize: theme.typography.bodySm,
    color: theme.colors.textSecondary,
    flexShrink: 1,
  },
});
