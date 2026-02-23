import { Stack, router, usePathname, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { GlobalLoading } from '@/src/components/ui/global-loading';
import { TopToast } from '@/src/components/ui/top-toast';
import { useNotificationsRuntime } from '@/src/hooks/use-notifications-runtime';
import { useAuthStore } from '@/src/store/authStore';

export default function RootLayout() {
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const pathname = usePathname();
  const segments = useSegments();
  const firstSegment = segments[0];

  useNotificationsRuntime();

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    const isSplashRoute = !firstSegment;
    const isAuthRoute =
      firstSegment === 'auth' ||
      firstSegment === '(auth)' ||
      pathname.startsWith('/auth') ||
      pathname === '/login' ||
      pathname === '/register';

    if (!token && !isAuthRoute && !isSplashRoute) {
      router.replace('/auth/login');
      return;
    }

    if (token && isAuthRoute) {
      router.replace('/(tabs)');
    }
  }, [firstSegment, isHydrated, pathname, token]);

  return (
    <SafeAreaProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: {
            backgroundColor: '#0F172A',
          },
        }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="auth" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="category/[id]" />
        <Stack.Screen name="product/[id]" />
        <Stack.Screen name="order/[id]" />
        <Stack.Screen name="order-success" />
        <Stack.Screen name="profile/edit" />
      </Stack>
      <GlobalLoading />
      <TopToast />
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}
