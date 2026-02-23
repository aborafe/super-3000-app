import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { theme } from '@/src/constants/theme';

const BAR_HEIGHT = 66;
const BUBBLE_SIZE = 54;
const NOTCH_SIZE = 66;
const BUBBLE_RISE = 28;
const HIDDEN_ROUTE_NAMES = new Set(['categories', 'notifications', 'products']);

interface VisibleTabRoute {
  route: BottomTabBarProps['state']['routes'][number];
  descriptor: BottomTabBarProps['descriptors'][string];
  originalIndex: number;
}

function resolveLabel(routeName: string, options: BottomTabBarProps['descriptors'][string]['options']): string {
  if (typeof options.tabBarLabel === 'string') {
    return options.tabBarLabel;
  }

  if (typeof options.title === 'string') {
    return options.title;
  }

  return routeName;
}

function toBadgeText(value: string | number): string {
  if (typeof value === 'number') {
    return value > 99 ? '99+' : String(value);
  }

  return value;
}

export function FloatingTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const bubbleTranslateX = useRef(new Animated.Value(0)).current;

  const visibleRoutes = useMemo<VisibleTabRoute[]>(() => {
    return state.routes
      .map((route, index) => ({
        route,
        descriptor: descriptors[route.key],
        originalIndex: index,
      }))
      .filter((item) => {
        const options = item.descriptor.options as { href?: unknown };
        if (HIDDEN_ROUTE_NAMES.has(item.route.name)) {
          return false;
        }

        return options.href !== null;
      });
  }, [descriptors, state.routes]);

  const activeRouteKey = state.routes[state.index]?.key;
  const activeVisibleIndex = visibleRoutes.findIndex((item) => item.route.key === activeRouteKey);
  const hasVisibleActiveRoute = activeVisibleIndex >= 0;
  const safeActiveVisibleIndex = hasVisibleActiveRoute ? activeVisibleIndex : 0;

  const visibleCount = Math.max(visibleRoutes.length, 1);
  const tabWidth = barWidth > 0 ? barWidth / visibleCount : 0;
  const targetBubbleLeft = tabWidth > 0 ? tabWidth * safeActiveVisibleIndex + (tabWidth - BUBBLE_SIZE) / 2 : 0;

  useEffect(() => {
    Animated.spring(bubbleTranslateX, {
      toValue: targetBubbleLeft,
      useNativeDriver: true,
      speed: 16,
      bounciness: 7,
    }).start();
  }, [bubbleTranslateX, targetBubbleLeft]);

  const onBarLayout = (event: LayoutChangeEvent) => {
    setBarWidth(event.nativeEvent.layout.width);
  };

  const notchOffset = (BUBBLE_SIZE - NOTCH_SIZE) / 2;

  return (
    <View pointerEvents="box-none" style={[styles.host, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.shell}>
        <View style={styles.shadowGlow} />
        <View style={styles.bar} onLayout={onBarLayout}>
          {barWidth > 0 && hasVisibleActiveRoute ? (
            <Animated.View style={[styles.notchCutout, { transform: [{ translateX: Animated.add(bubbleTranslateX, new Animated.Value(notchOffset)) }] }]} />
          ) : null}

          {visibleRoutes.map((item, index) => {
            const { route, descriptor, originalIndex } = item;
            const isFocused = originalIndex === state.index;
            const options = descriptor.options;
            const label = resolveLabel(route.name, options);
            const tabBarBadge = options.tabBarBadge;

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            const activeTint = options.tabBarActiveTintColor ?? '#FFFFFF';
            const inactiveTint = options.tabBarInactiveTintColor ?? '#667085';
            const iconColor = isFocused ? activeTint : inactiveTint;
            const iconNode = options.tabBarIcon?.({
              focused: isFocused,
              color: iconColor,
              size: 22,
            });

            return (
              <Pressable
                key={route.key}
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                testID={options.tabBarButtonTestID}
                onPress={onPress}
                onLongPress={onLongPress}
                style={styles.tabButton}>
                <View style={styles.iconSlot}>{!isFocused ? iconNode : <View style={styles.iconPlaceholder} />}</View>
                <Text style={[styles.tabLabel, isFocused ? styles.tabLabelFocused : undefined]} numberOfLines={1}>
                  {label}
                </Text>

                {!isFocused && (typeof tabBarBadge === 'number' || typeof tabBarBadge === 'string') ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{toBadgeText(tabBarBadge)}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>

        {barWidth > 0 && hasVisibleActiveRoute && visibleRoutes[safeActiveVisibleIndex] ? (
          <Animated.View style={[styles.activeBubbleWrap, { transform: [{ translateX: bubbleTranslateX }] }]}>
            <View style={styles.activeBubble}>
              {visibleRoutes[safeActiveVisibleIndex].descriptor.options.tabBarIcon?.({
                focused: true,
                color: '#FFFFFF',
                size: 24,
              })}
            </View>

            {(typeof visibleRoutes[safeActiveVisibleIndex].descriptor.options.tabBarBadge === 'number' ||
              typeof visibleRoutes[safeActiveVisibleIndex].descriptor.options.tabBarBadge === 'string') ? (
              <View style={styles.bubbleBadge}>
                <Text style={styles.badgeText}>
                  {toBadgeText(visibleRoutes[safeActiveVisibleIndex].descriptor.options.tabBarBadge as string | number)}
                </Text>
              </View>
            ) : null}
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: BUBBLE_RISE,
    backgroundColor: 'transparent',
    pointerEvents: 'box-none',
  },
  shell: {
    marginHorizontal: 22,
  },
  shadowGlow: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 2,
    height: 20,
    borderRadius: theme.radius.pill,
    backgroundColor: 'transparent',
  },
  bar: {
    height: BAR_HEIGHT,
    borderRadius: 18,
    backgroundColor: theme.colors.surfaceAlt,
    borderWidth: 1,
    borderColor: 'rgba(123, 182, 255, 0.26)',
    flexDirection: 'row',
    alignItems: 'stretch',
    overflow: 'hidden',
  },
  notchCutout: {
    position: 'absolute',
    top: -NOTCH_SIZE * 0.56,
    width: NOTCH_SIZE,
    height: NOTCH_SIZE,
    borderRadius: NOTCH_SIZE / 2,
    backgroundColor: 'transparent',
    zIndex: 2,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    paddingBottom: 7,
    zIndex: 1,
  },
  iconSlot: {
    minHeight: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconPlaceholder: {
    width: 22,
    height: 22,
  },
  tabLabel: {
    marginTop: 5,
    fontFamily: theme.typography.body,
    fontSize: 12,
    color: '#6D7280',
  },
  tabLabelFocused: {
    fontFamily: theme.typography.heading,
    color: '#FFFFFF',
  },
  activeBubbleWrap: {
    position: 'absolute',
    top: -28,
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  activeBubble: {
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    backgroundColor: 'rgba(15, 36, 72, 0.96)',
    borderWidth: 4,
    borderColor: '#D7ECFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: '26%',
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleBadge: {
    position: 'absolute',
    top: -2,
    right: -6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: '#E11D48',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: theme.typography.heading,
    includeFontPadding: false,
  },
});
