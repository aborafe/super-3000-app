import { memo } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { PriceDisplay } from '@/src/components/ui/price-display';
import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { useFavoritesStore } from '@/src/store/favorites.store';
import { Product } from '@/src/types/product';

interface ProductCardProps {
  product: Product;
  canViewPrice: boolean;
  onPress: () => void;
  onQuickAdd?: () => void;
  compact?: boolean;
}

function ProductCardComponent({
  product,
  canViewPrice,
  onPress,
  onQuickAdd,
  compact = false,
}: ProductCardProps) {
  const isLiked = useFavoritesStore((state) => state.favoriteIds.includes(product.id));
  const toggleFavorite = useFavoritesStore((state) => state.toggleFavorite);
  const { t } = useTranslation();
  const pressed = useSharedValue(0);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: withSpring(pressed.value ? 0.975 : 1, {
          damping: 18,
          stiffness: 240,
        }),
      },
      {
        translateY: withSpring(pressed.value ? 2 : 0, {
          damping: 19,
          stiffness: 240,
        }),
      },
    ],
  }));

  const likeColor = isLiked ? '#7CCBFF' : 'rgba(225, 239, 255, 0.88)';

  return (
    <Animated.View style={[styles.card, compact ? styles.cardCompact : undefined, cardAnimatedStyle]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => {
          pressed.value = 1;
        }}
        onPressOut={() => {
          pressed.value = 0;
        }}>
        <Image
          source={{ uri: product.imageUrl }}
          style={[styles.image, compact ? styles.imageCompact : undefined]}
          transition={130}
          contentFit="cover"
        />
        <Pressable
          onPress={() => toggleFavorite(product)}
          style={styles.likeButton}
          hitSlop={10}>
          <MaterialCommunityIcons
            name={isLiked ? 'heart' : 'heart-outline'}
            size={18}
            color={likeColor}
          />
        </Pressable>
      </Pressable>
      <View style={styles.content}>
        <Text numberOfLines={1} style={styles.brand}>
          {product.brand}
        </Text>
        <Text numberOfLines={2} style={styles.name}>
          {product.name}
        </Text>
        <Text style={styles.sku}>{product.sku}</Text>
        <View style={styles.footer}>
          <PriceDisplay amount={product.basePrice} approved={canViewPrice} unit={product.unitLabel} />
          {onQuickAdd ? (
            <Pressable onPress={onQuickAdd} style={styles.quickAdd}>
              <MaterialCommunityIcons name="cart-plus" size={14} color={theme.colors.textPrimary} />
              <Text style={styles.quickAddText}>{t('product.quickAdd')}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
}

export const ProductCard = memo(ProductCardComponent);

const styles = StyleSheet.create({
  card: {
    ...theme.card.surface,
    minHeight: theme.card.heights.product,
    overflow: 'hidden',
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.glass,
    ...theme.shadow.strong,
  },
  cardCompact: {
    minHeight: 280,
  },
  image: {
    width: '100%',
    height: theme.card.heights.productImage,
  },
  imageCompact: {
    height: theme.card.heights.productImage - 8,
  },
  likeButton: {
    position: 'absolute',
    top: theme.spacing.sm,
    right: theme.spacing.sm,
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(212, 229, 255, 0.35)',
    backgroundColor: 'rgba(7, 16, 34, 0.52)',
  },
  content: {
    flex: 1,
    paddingHorizontal: theme.card.padding.normal,
    paddingVertical: theme.card.padding.normal,
    gap: 6,
  },
  brand: {
    ...theme.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  name: {
    ...theme.text.body,
    fontFamily: theme.typography.heading,
    fontSize: 17,
  },
  sku: {
    ...theme.text.sku,
    opacity: 0.82,
  },
  footer: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
  },
  quickAdd: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: theme.radius.md,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(123, 180, 255, 0.35)',
    backgroundColor: 'rgba(59, 130, 246, 0.35)',
    ...theme.shadow.soft,
  },
  quickAddText: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
    fontSize: 12,
    letterSpacing: 0.3,
  },
});
