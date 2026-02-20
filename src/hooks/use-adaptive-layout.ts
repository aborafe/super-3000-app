import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const FLOATING_TAB_BAR_HEIGHT = 66;
const FLOATING_TAB_BAR_BUBBLE_RISE = 28;
const FLOATING_TAB_BAR_BOTTOM_PADDING = 10;
const EXTRA_CONTENT_BUFFER = 20;

export function useAdaptiveLayout() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  return useMemo(() => {
    const isSmallPhone = width < 360;
    const isCompact = width < 390;
    const isTablet = width >= 768;
    const horizontalPadding = isTablet ? 24 : 16;
    const tabBarReservedHeight =
      FLOATING_TAB_BAR_HEIGHT +
      FLOATING_TAB_BAR_BUBBLE_RISE +
      Math.max(insets.bottom, FLOATING_TAB_BAR_BOTTOM_PADDING) +
      EXTRA_CONTENT_BUFFER;

    return {
      width,
      height,
      isSmallPhone,
      isCompact,
      isTablet,
      horizontalPadding,
      tabBarReservedHeight,
      listBottomPadding: tabBarReservedHeight + 18,
    };
  }, [height, insets.bottom, width]);
}
