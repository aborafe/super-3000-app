import { ReactNode } from 'react';
import { StyleProp, StyleSheet, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';

import { theme } from '@/src/constants/theme';

interface AppInputProps extends TextInputProps {
  label: string;
  rightNode?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

export function AppInput({ label, rightNode, containerStyle, ...rest }: AppInputProps) {
  return (
    <View style={[styles.container, containerStyle]}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputShell}>
        <TextInput
          placeholderTextColor={theme.colors.textSecondary}
          style={styles.input}
          selectionColor={theme.colors.primary}
          {...rest}
        />
        {rightNode}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: theme.spacing.md,
  },
  label: {
    ...theme.text.muted,
    marginBottom: 6,
    color: theme.colors.textPrimary,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: 'rgba(14, 39, 68, 0.78)',
    paddingHorizontal: theme.spacing.md,
    minHeight: 50,
  },
  input: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontFamily: theme.typography.body,
    fontSize: theme.typography.bodyLg,
    paddingVertical: 10,
  },
});
