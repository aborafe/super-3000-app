import { StyleSheet, Text, View } from 'react-native';

import { theme } from '@/src/constants/theme';

interface BadgeProps {
  label: string;
  tone?: 'neutral' | 'accent' | 'warning';
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const containerStyle =
    tone === 'accent'
      ? styles.accentContainer
      : tone === 'warning'
        ? styles.warningContainer
        : styles.neutralContainer;
  const labelStyle =
    tone === 'accent'
      ? styles.accentLabel
      : tone === 'warning'
        ? styles.warningLabel
        : styles.neutralLabel;

  return (
    <View style={[styles.base, containerStyle]}>
      <Text style={[styles.label, labelStyle]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 4,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  label: {
    fontFamily: theme.typography.heading,
    fontSize: theme.typography.bodySm,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  neutralContainer: {
    borderColor: theme.colors.border,
    backgroundColor: 'rgba(28, 47, 76, 0.5)',
  },
  neutralLabel: {
    color: theme.colors.textSecondary,
  },
  accentContainer: {
    borderColor: theme.colors.accent,
    backgroundColor: 'rgba(245, 180, 0, 0.12)',
  },
  accentLabel: {
    color: theme.colors.accent,
  },
  warningContainer: {
    borderColor: '#F97316',
    backgroundColor: 'rgba(249, 115, 22, 0.12)',
  },
  warningLabel: {
    color: '#FDBA74',
  },
});
