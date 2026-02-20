import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';

import { theme } from '@/src/constants/theme';

type ButtonVariant = 'primary' | 'accent' | 'ghost';

interface MetalButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: ButtonVariant;
  style?: StyleProp<ViewStyle>;
}

export function MetalButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  variant = 'primary',
  style,
}: MetalButtonProps) {
  const isDisabled = disabled || loading;
  const accentTextColor = isDisabled ? '#F8FAFC' : '#1F2A37';

  if (variant === 'ghost') {
    return (
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        style={({ pressed }) => [
          styles.ghostButton,
          pressed && !isDisabled ? styles.pressed : undefined,
          isDisabled ? styles.disabled : undefined,
          style,
        ]}>
        {loading ? (
          <ActivityIndicator color={theme.colors.textPrimary} />
        ) : (
          <Text style={styles.ghostLabel}>{label}</Text>
        )}
      </Pressable>
    );
  }

  const gradient = variant === 'accent' ? theme.gradients.metallic : theme.gradients.button;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.buttonShell,
        pressed && !isDisabled ? styles.pressed : undefined,
        isDisabled ? styles.disabled : undefined,
        style,
      ]}>
      <LinearGradient
        colors={[...gradient]}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}>
        {loading ? (
          <ActivityIndicator color={variant === 'accent' ? accentTextColor : theme.colors.textPrimary} />
        ) : (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[
              styles.label,
              variant === 'accent' ? styles.accentLabel : undefined,
              variant === 'accent' ? { color: accentTextColor } : undefined,
            ]}>
            {label}
          </Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  buttonShell: {
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    ...theme.shadow.strong,
  },
  gradient: {
    minHeight: 56,
    paddingHorizontal: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(214, 235, 255, 0.36)',
  },
  label: {
    fontFamily: theme.typography.heading,
    fontSize: theme.typography.bodyLg,
    color: theme.colors.textPrimary,
    letterSpacing: 0.6,
  },
  accentLabel: {
    color: '#1F2A37',
  },
  ghostButton: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 22, 43, 0.62)',
  },
  ghostLabel: {
    fontFamily: theme.typography.body,
    fontSize: theme.typography.bodyMd,
    color: theme.colors.textPrimary,
  },
  pressed: {
    opacity: 0.85,
  },
  disabled: {
    opacity: 0.78,
  },
});
