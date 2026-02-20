import { StyleSheet, View } from 'react-native';

import { SkeletonBlock } from '@/src/components/ui/skeleton-block';
import { theme } from '@/src/constants/theme';

export function ProductCardSkeleton() {
  return (
    <View style={styles.card}>
      <SkeletonBlock height={theme.card.heights.productImage} />
      <View style={styles.content}>
        <SkeletonBlock height={12} width="45%" />
        <SkeletonBlock height={16} width="90%" />
        <SkeletonBlock height={16} width="75%" />
        <SkeletonBlock height={14} width="55%" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...theme.card.surface,
    minHeight: theme.card.heights.product,
    backgroundColor: 'rgba(10, 31, 54, 0.7)',
    overflow: 'hidden',
  },
  content: {
    paddingHorizontal: theme.card.padding.normal,
    paddingVertical: theme.card.padding.compact,
    gap: 8,
  },
});
