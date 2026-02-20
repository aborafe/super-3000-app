import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';

import { APP_CONFIG } from '@/src/constants/config';

interface UseRealtimeRefreshOptions {
  enabled?: boolean;
  intervalMs?: number;
}

export function useRealtimeRefresh(
  refresh: () => void | Promise<void>,
  { enabled = true, intervalMs = APP_CONFIG.liveSyncIntervalMs }: UseRealtimeRefreshOptions = {},
) {
  const refreshRef = useRef(refresh);
  const isRunningRef = useRef(false);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  const run = useCallback(async () => {
    if (!enabled || isRunningRef.current) {
      return;
    }

    isRunningRef.current = true;
    try {
      await refreshRef.current();
    } finally {
      isRunningRef.current = false;
    }
  }, [enabled]);

  useFocusEffect(
    useCallback(() => {
      if (!enabled) {
        return undefined;
      }

      void run();
      const timer = setInterval(() => {
        void run();
      }, intervalMs);

      return () => {
        clearInterval(timer);
      };
    }, [enabled, intervalMs, run]),
  );

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const subscription = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') {
        void run();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [enabled, run]);
}
