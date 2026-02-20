import { useEffect, useMemo, useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { theme } from '@/src/constants/theme';

interface QuantityStepperProps {
  value: number;
  onChange: (nextValue: number) => void;
  min?: number;
  max?: number;
}

export function QuantityStepper({ value, onChange, min = 1, max = 999 }: QuantityStepperProps) {
  const [draft, setDraft] = useState(String(value));
  const decreaseDisabled = value <= min;
  const increaseDisabled = value >= max;
  const containerValue = useMemo(() => Math.min(max, Math.max(min, value)), [max, min, value]);

  useEffect(() => {
    setDraft(String(containerValue));
  }, [containerValue]);

  function applyFromDraft(nextDraft: string, fallbackToMin = false) {
    const normalized = nextDraft.replace(/\D/g, '');
    if (!normalized) {
      if (fallbackToMin) {
        onChange(min);
        setDraft(String(min));
      }
      return;
    }

    const next = Math.min(max, Math.max(min, Number(normalized)));
    onChange(next);
    setDraft(String(next));
  }

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => onChange(Math.max(min, value - 1))}
        disabled={decreaseDisabled}
        style={({ pressed }) => [
          styles.button,
          pressed && !decreaseDisabled ? styles.pressed : undefined,
          decreaseDisabled ? styles.disabled : undefined,
        ]}>
        <MaterialCommunityIcons name="minus" size={20} color={theme.colors.textPrimary} />
      </Pressable>
      <TextInput
        value={draft}
        onChangeText={(text) => {
          const normalized = text.replace(/\D/g, '');
          setDraft(normalized);
          if (normalized) {
            applyFromDraft(normalized);
          }
        }}
        onEndEditing={() => applyFromDraft(draft, true)}
        keyboardType="number-pad"
        returnKeyType="done"
        style={styles.valueInput}
        textAlign="center"
        selectTextOnFocus
      />
      <Pressable
        onPress={() => onChange(Math.min(max, value + 1))}
        disabled={increaseDisabled}
        style={({ pressed }) => [
          styles.button,
          pressed && !increaseDisabled ? styles.pressed : undefined,
          increaseDisabled ? styles.disabled : undefined,
        ]}>
        <MaterialCommunityIcons name="plus" size={20} color={theme.colors.textPrimary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 48,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
    ...theme.shadow.soft,
  },
  button: {
    width: 56,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueInput: {
    flex: 1,
    textAlign: 'center',
    color: theme.colors.textPrimary,
    fontFamily: theme.typography.heading,
    fontSize: 24,
    letterSpacing: 0.4,
    paddingHorizontal: theme.spacing.xs,
  },
  pressed: {
    backgroundColor: 'rgba(84, 158, 255, 0.28)',
  },
  disabled: {
    opacity: 0.45,
  },
});
