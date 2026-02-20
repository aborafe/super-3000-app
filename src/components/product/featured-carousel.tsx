import { useMemo, useRef, useState } from 'react';
import { FlatList, ListRenderItemInfo, StyleSheet, View, useWindowDimensions } from 'react-native';

import { ProductCard } from '@/src/components/product/product-card';
import { theme } from '@/src/constants/theme';
import { Product } from '@/src/types/product';

interface FeaturedCarouselProps {
  products: Product[];
  canViewPrice: boolean;
  onSelectProduct: (productId: string) => void;
  onQuickAdd: (product: Product) => void;
}

export function FeaturedCarousel({
  products,
  canViewPrice,
  onSelectProduct,
  onQuickAdd,
}: FeaturedCarouselProps) {
  const { width } = useWindowDimensions();
  const [activeIndex, setActiveIndex] = useState(0);
  const cardWidth = Math.min(width - 70, 350);
  const listRef = useRef<FlatList<Product>>(null);

  const renderItem = ({ item }: ListRenderItemInfo<Product>) => (
    <View style={[styles.cardWrap, { width: cardWidth }]}>
      <ProductCard
        product={item}
        compact
        canViewPrice={canViewPrice}
        onPress={() => onSelectProduct(item.id)}
        onQuickAdd={() => onQuickAdd(item)}
      />
    </View>
  );

  const dots = useMemo(
    () =>
      products.map((product, index) => (
        <View key={product.id} style={[styles.dot, index === activeIndex ? styles.dotActive : undefined]} />
      )),
    [activeIndex, products],
  );

  return (
    <View>
      <FlatList
        ref={listRef}
        horizontal
        data={products}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsHorizontalScrollIndicator={false}
        snapToInterval={cardWidth + theme.spacing.md}
        decelerationRate="fast"
        removeClippedSubviews
        onMomentumScrollEnd={(event) => {
          const offsetX = event.nativeEvent.contentOffset.x;
          const nextIndex = Math.round(offsetX / (cardWidth + theme.spacing.md));
          setActiveIndex(Math.max(0, Math.min(nextIndex, products.length - 1)));
        }}
      />
      <View style={styles.dotsRow}>{dots}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingBottom: theme.spacing.sm,
    paddingRight: theme.spacing.md,
  },
  cardWrap: {
    marginRight: theme.spacing.md,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: theme.spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2B436E',
  },
  dotActive: {
    backgroundColor: theme.colors.accent,
    width: 20,
  },
});
