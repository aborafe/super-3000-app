import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { theme } from '@/src/constants/theme';
import { CartLineItem } from '@/src/types/cart';
import { formatCurrency } from '@/src/utils/format';

interface CartItemRowProps {
  item: CartLineItem;
  canViewPrice: boolean;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

export function CartItemRow({ item, canViewPrice, onQuantityChange, onRemove }: CartItemRowProps) {
  const lineTotal = item.quantity * item.selectedPrice;
  const canDecrease = item.quantity > 1;

  return (
    <View style={styles.row}>
      <View style={styles.imageFrame}>
        <Image source={{ uri: item.imageUrl }} style={styles.image} contentFit="cover" transition={120} />
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.meta}>{item.sku}</Text>
        <View style={styles.bottomRow}>
          <View style={styles.qtyInlineControl}>
            <Pressable
              style={styles.qtyControlButton}
              onPress={() => onQuantityChange(Math.max(1, item.quantity - 1))}
              disabled={!canDecrease}>
              <MaterialCommunityIcons
                name="minus"
                size={15}
                color={canDecrease ? '#87C5FF' : 'rgba(166, 196, 240, 0.48)'}
              />
            </Pressable>
            <Text style={styles.qtyControlValue}>{item.quantity}</Text>
            <Pressable style={styles.qtyControlButton} onPress={() => onQuantityChange(item.quantity + 1)}>
              <MaterialCommunityIcons name="plus" size={15} color="#87C5FF" />
            </Pressable>
          </View>
          <Pressable onPress={onRemove} style={styles.removeButton}>
            <MaterialCommunityIcons name="trash-can-outline" size={14} color="#FCA5A5" />
          </Pressable>
        </View>
      </View>
      <Text style={styles.price}>{canViewPrice ? formatCurrency(lineTotal) : '--'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(122, 176, 255, 0.2)',
    backgroundColor: 'rgba(14, 33, 64, 0.7)',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  imageFrame: {
    width: 82,
    height: 82,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(57, 119, 192, 0.36)',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    justifyContent: 'center',
    gap: 6,
  },
  name: {
    color: theme.colors.textPrimary,
    fontFamily: theme.typography.heading,
    fontSize: 18,
    lineHeight: 22,
  },
  meta: {
    color: theme.colors.textSecondary,
    fontFamily: theme.typography.body,
    fontSize: 13,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  qtyInlineControl: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(130, 183, 255, 0.42)',
    borderRadius: 999,
    backgroundColor: 'rgba(12, 31, 60, 0.86)',
    paddingHorizontal: 4,
    height: 30,
  },
  qtyControlButton: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyControlValue: {
    minWidth: 24,
    textAlign: 'center',
    color: theme.colors.textPrimary,
    fontFamily: theme.typography.heading,
    fontSize: 15,
  },
  price: {
    color: theme.colors.primaryLight,
    fontFamily: theme.typography.heading,
    fontSize: 16,
    textAlign: 'right',
    minWidth: 84,
  },
  removeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(252, 165, 165, 0.22)',
    backgroundColor: 'rgba(127, 29, 29, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
