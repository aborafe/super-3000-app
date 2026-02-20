import { TextStyle, ViewStyle } from 'react-native';

import { colors, gradients, palette } from '@/src/theme/colors';
import { radius, spacing } from '@/src/theme/spacing';
import { fonts, fontSize } from '@/src/theme/typography';

export const theme = {
  colors,
  gradients,
  spacing,
  radius,
  typography: {
    heading: fonts.heading,
    body: fonts.body,
    mono: fonts.mono,
    title: fontSize.title,
    h1: fontSize.h1,
    h2: fontSize.h2,
    bodyLg: fontSize.bodyLg,
    bodyMd: fontSize.bodyMd,
    bodySm: fontSize.bodySm,
  },
  shadow: {
    strong: {
      shadowColor: '#3B82F6',
      shadowOpacity: 0.34,
      shadowRadius: 24,
      shadowOffset: {
        width: 0,
        height: 12,
      },
      elevation: 14,
    } satisfies ViewStyle,
    medium: {
      shadowColor: '#20499B',
      shadowOpacity: 0.24,
      shadowRadius: 16,
      shadowOffset: {
        width: 0,
        height: 8,
      },
      elevation: 8,
    } satisfies ViewStyle,
    soft: {
      shadowColor: '#132F6E',
      shadowOpacity: 0.16,
      shadowRadius: 10,
      shadowOffset: {
        width: 0,
        height: 4,
      },
      elevation: 5,
    } satisfies ViewStyle,
  },
  card: {
    surface: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      backgroundColor: colors.surface,
    } satisfies ViewStyle,
    padding: {
      normal: spacing.md,
      compact: spacing.sm,
    },
    heights: {
      product: 312,
      productImage: 158,
      category: 158,
      order: 140,
      cartRow: 112,
    },
  },
  text: {
    title: {
      fontFamily: fonts.heading,
      fontSize: fontSize.title,
      color: palette.white,
      letterSpacing: 0.3,
    } satisfies TextStyle,
    sectionTitle: {
      fontFamily: fonts.heading,
      fontSize: fontSize.h2,
      color: palette.white,
      letterSpacing: 0.2,
    } satisfies TextStyle,
    body: {
      fontFamily: fonts.body,
      fontSize: fontSize.bodyMd,
      color: palette.white,
    } satisfies TextStyle,
    muted: {
      fontFamily: fonts.body,
      fontSize: 13,
      color: palette.gray,
    } satisfies TextStyle,
    sku: {
      fontFamily: fonts.mono,
      fontSize: fontSize.bodySm,
      color: palette.lightBlue,
      letterSpacing: 0.8,
    } satisfies TextStyle,
  },
} as const;

export type AppTheme = typeof theme;
