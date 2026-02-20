import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { theme } from '@/src/constants/theme';
import { useLoadingStore } from '@/src/store/loading.store';

export function GlobalLoading() {
  const isGlobalLoading = useLoadingStore((state) => state.isGlobalLoading);

  if (!isGlobalLoading) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <View style={styles.card}>
        <ActivityIndicator size="small" color={theme.colors.accent} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 12,
    zIndex: 60,
    elevation: 60,
  },
  card: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(6, 23, 43, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(125, 184, 255, 0.28)',
  },
});
