import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { theme } from '@/src/constants/theme';

interface ScreenTitleProps {
  title: string;
  subtitle?: string;
  rightNode?: ReactNode;
}

export function ScreenTitle({ title, subtitle, rightNode }: ScreenTitleProps) {
  return (
    <View style={styles.row}>
      <View style={styles.grow}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {rightNode}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xl,
  },
  grow: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  title: {
    ...theme.text.title,
    fontSize: theme.typography.title,
  },
  subtitle: {
    ...theme.text.muted,
    marginTop: 6,
  },
});
