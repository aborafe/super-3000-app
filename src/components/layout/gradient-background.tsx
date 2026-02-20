import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { theme } from '@/src/constants/theme';

export function GradientBackground() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <LinearGradient
        colors={[...theme.gradients.app]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      <View style={[styles.bloom, styles.bloomTop]} />
      <View style={[styles.bloom, styles.bloomCenter]} />
      <View style={[styles.bloom, styles.bloomBottom]} />
    </View>
  );
}

const styles = StyleSheet.create({
  bloom: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
  },
  bloomTop: {
    width: 260,
    height: 260,
    top: -90,
    right: -40,
  },
  bloomCenter: {
    width: 180,
    height: 180,
    top: '33%',
    left: -72,
    backgroundColor: 'rgba(95, 162, 255, 0.13)',
  },
  bloomBottom: {
    width: 220,
    height: 220,
    bottom: -100,
    right: '24%',
    backgroundColor: 'rgba(88, 191, 255, 0.1)',
  },
});
