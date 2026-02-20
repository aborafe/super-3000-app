import { useCallback, useEffect, useMemo, useRef } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { theme } from '@/src/constants/theme';
import { ToastTone, useToastStore } from '@/src/store/toastStore';

const ENTER_DURATION_MS = 220;
const EXIT_DURATION_MS = 180;
const DEFAULT_DURATION_MS = 1600;

const toneConfig: Record<
  ToastTone,
  {
    icon: keyof typeof MaterialCommunityIcons.glyphMap;
    borderColor: string;
    iconColor: string;
    iconBackground: string;
  }
> = {
  success: {
    icon: 'check-circle',
    borderColor: 'rgba(74, 222, 128, 0.86)',
    iconColor: '#4ADE80',
    iconBackground: 'rgba(74, 222, 128, 0.2)',
  },
  error: {
    icon: 'alert-circle',
    borderColor: 'rgba(248, 113, 113, 0.9)',
    iconColor: '#F87171',
    iconBackground: 'rgba(248, 113, 113, 0.2)',
  },
  info: {
    icon: 'information',
    borderColor: 'rgba(125, 184, 255, 0.9)',
    iconColor: '#7DB8FF',
    iconBackground: 'rgba(125, 184, 255, 0.22)',
  },
};

export function TopToast() {
  const activeToast = useToastStore((state) => state.activeToast);
  const hideToast = useToastStore((state) => state.hideToast);
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-20)).current;
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentToastIdRef = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (!hideTimerRef.current) {
      return;
    }

    clearTimeout(hideTimerRef.current);
    hideTimerRef.current = null;
  }, []);

  const animateOut = useCallback(
    (onComplete: () => void) => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: EXIT_DURATION_MS,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: -20,
          duration: EXIT_DURATION_MS,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          onComplete();
        }
      });
    },
    [opacity, translateY],
  );

  const dismiss = useCallback(() => {
    if (!activeToast) {
      return;
    }

    const toastId = activeToast.id;
    clearTimer();
    animateOut(() => {
      if (currentToastIdRef.current === toastId) {
        hideToast();
        currentToastIdRef.current = null;
      }
    });
  }, [activeToast, animateOut, clearTimer, hideToast]);

  useEffect(() => {
    if (!activeToast) {
      return;
    }

    currentToastIdRef.current = activeToast.id;
    clearTimer();
    opacity.stopAnimation();
    translateY.stopAnimation();
    opacity.setValue(0);
    translateY.setValue(-20);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: ENTER_DURATION_MS,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: ENTER_DURATION_MS,
        useNativeDriver: true,
      }),
    ]).start();

    hideTimerRef.current = setTimeout(() => {
      if (currentToastIdRef.current !== activeToast.id) {
        return;
      }

      dismiss();
    }, activeToast.durationMs ?? DEFAULT_DURATION_MS);

    return clearTimer;
  }, [activeToast, clearTimer, dismiss, opacity, translateY]);

  const tone = activeToast?.tone ?? 'info';
  const config = useMemo(() => toneConfig[tone], [tone]);

  if (!activeToast) {
    return null;
  }

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <Animated.View
        style={[
          styles.toast,
          {
            marginTop: insets.top + 10,
            opacity,
            transform: [{ translateY }],
            borderColor: config.borderColor,
          },
        ]}>
        <Pressable onPress={dismiss} style={styles.pressable}>
          <View style={[styles.iconWrap, { backgroundColor: config.iconBackground }]}>
            <MaterialCommunityIcons name={config.icon} size={16} color={config.iconColor} />
          </View>
          <View style={styles.content}>
            <Text numberOfLines={1} style={styles.title}>
              {activeToast.title}
            </Text>
            {activeToast.message ? (
              <Text numberOfLines={2} style={styles.message}>
                {activeToast.message}
              </Text>
            ) : null}
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 50,
    elevation: 50,
  },
  toast: {
    marginHorizontal: theme.spacing.md,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    backgroundColor: 'rgba(8, 24, 44, 0.8)',
    shadowColor: '#000000',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: {
      width: 0,
      height: 5,
    },
    elevation: 6,
  },
  pressable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
  },
  iconWrap: {
    width: 24,
    height: 24,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    fontFamily: theme.typography.heading,
    fontSize: theme.typography.bodyMd,
    color: theme.colors.textPrimary,
  },
  message: {
    ...theme.text.muted,
    color: '#D3E2F6',
    marginTop: 2,
  },
});
