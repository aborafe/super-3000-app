import { useEffect, useMemo, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { theme } from '@/src/constants/theme';
import { ProductCategory } from '@/src/types/product';

interface CategoryCardProps {
  category: ProductCategory;
  onPress?: () => void;
  compact?: boolean;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function CategoryCard({ category, onPress, compact = false }: CategoryCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const pressed = useSharedValue(0);

  useEffect(() => {
    setImageFailed(false);
  }, [category.coverImageUrl]);

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: withSpring(pressed.value ? 0.97 : 1, {
          damping: 18,
          stiffness: 250,
        }),
      },
      {
        translateY: withSpring(pressed.value ? 1 : 0, {
          damping: 18,
          stiffness: 230,
        }),
      },
    ],
  }));

  const iconName = useMemo(
    () => category.icon as keyof typeof MaterialCommunityIcons.glyphMap,
    [category.icon],
  );
  const shouldShowCover = Boolean(category.coverImageUrl) && !imageFailed;

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        pressed.value = 1;
      }}
      onPressOut={() => {
        pressed.value = 0;
      }}
      style={[
        styles.card,
        compact ? styles.cardCompact : undefined,
        cardAnimatedStyle,
      ]}>
      <View style={styles.imagePlate}>
        {shouldShowCover ? (
          <Image
            source={{ uri: category.coverImageUrl }}
            style={styles.coverImage}
            contentFit="contain"
            transition={120}
            onError={() => setImageFailed(true)}
          />
        ) : (
          <View
            style={[
              styles.placeholderWrap,
              { backgroundColor: `${category.accentColor}14`, borderColor: `${category.accentColor}33` },
            ]}>
            <View style={[styles.iconWrap, { backgroundColor: `${category.accentColor}26` }]}>
              <MaterialCommunityIcons name={iconName} size={26} color={category.accentColor} />
            </View>
          </View>
        )}
      </View>
      <Text numberOfLines={1} style={styles.name}>
        {category.name}
      </Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...theme.card.surface,
    minHeight: theme.card.heights.category,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    gap: theme.spacing.sm,
    ...theme.shadow.medium,
  },
  cardCompact: {
    minHeight: 132,
  },
  imagePlate: {
    width: '100%',
    height: 98,
    borderRadius: theme.radius.md,
    backgroundColor: '#F6FAFF',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.soft,
  },
  coverImage: {
    width: '84%',
    height: '84%',
  },
  placeholderWrap: {
    width: '86%',
    height: '82%',
    borderRadius: theme.radius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    color: theme.colors.textPrimary,
    fontFamily: theme.typography.heading,
    fontSize: theme.typography.bodyLg,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
});
