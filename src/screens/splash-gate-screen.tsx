import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { LogoMark } from '@/src/components/ui/logo-mark';
import { APP_CONFIG } from '@/src/constants/config';
import { theme } from '@/src/constants/theme';
import { useTranslation } from '@/src/i18n/use-translation';
import { useAuthStore } from '@/src/store/authStore';

export default function SplashGateScreen() {
  const { t } = useTranslation();
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const bootstrapAuth = useAuthStore((state) => state.bootstrapAuth);
  const opacity = useRef(new Animated.Value(0.5)).current;
  const scale = useRef(new Animated.Value(0.94)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const [gateOpen, setGateOpen] = useState(false);

  useEffect(() => {
    bootstrapAuth();
  }, [bootstrapAuth]);

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 550,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.68,
          duration: 550,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    );

    Animated.timing(scale, {
      toValue: 1,
      duration: 700,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    pulse.start();

    return () => {
      pulse.stop();
    };
  }, [opacity, scale]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    Animated.timing(progress, {
      toValue: 1,
      duration: APP_CONFIG.splashDurationMs,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(() => {
      setGateOpen(true);
    });
  }, [isHydrated, progress]);

  useEffect(() => {
    if (!gateOpen || !isHydrated) {
      return;
    }

    router.replace(token ? '/(tabs)' : '/auth/login');
  }, [gateOpen, isHydrated, token]);

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['8%', '100%'],
  });

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoWrap, { opacity, transform: [{ scale }] }]}>
        <LogoMark />
      </Animated.View>
      <Text style={styles.tagline}>{t('splash.tagline')}</Text>
      <View style={styles.progressTrack}>
        <Animated.View style={[styles.progressFill, { width: progressWidth }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingHorizontal: theme.spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoWrap: {
    marginBottom: theme.spacing.md,
  },
  tagline: {
    ...theme.text.muted,
    color: '#BDD4F5',
    letterSpacing: 0.8,
    textAlign: 'center',
    marginBottom: theme.spacing.xl,
  },
  progressTrack: {
    width: '70%',
    height: 6,
    borderRadius: theme.radius.pill,
    backgroundColor: '#203A60',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.accent,
  },
});
