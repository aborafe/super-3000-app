import { Pressable, StyleSheet, Text, View } from 'react-native';

import { theme } from '@/src/constants/theme';

interface SectionHeaderProps {
  title: string;
  hint?: string;
  actionLabel?: string;
  onActionPress?: () => void;
}

export function SectionHeader({ title, hint, actionLabel, onActionPress }: SectionHeaderProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {actionLabel ? (
        <Pressable onPress={onActionPress} hitSlop={8}>
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  title: {
    ...theme.text.sectionTitle,
  },
  hint: {
    ...theme.text.muted,
  },
  action: {
    fontFamily: theme.typography.heading,
    color: theme.colors.primaryLight,
    fontSize: theme.typography.bodyMd,
  },
});
