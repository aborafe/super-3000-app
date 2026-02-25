import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { setUnauthorizedHandler } from '@/src/api/auth-session';
import {
  fetchCurrentUser,
  deleteToken,
  getToken,
  login as loginService,
  logoutRemote,
  register as registerService,
  setToken,
  updateCurrentUserProfile,
} from '@/src/services/auth';
import { APP_CONFIG } from '@/src/constants/config';
import { setAccessToken } from '@/src/services/api/auth-token';
import { LoginRequest, RegisterRequest, TradeUser, UpdateProfileRequest } from '@/src/types/auth';
import { useNotificationsStore } from '@/src/store/notifications.store';

const USER_KEY = 'super3000-user';
const PUSH_TOKEN_KEY = 'super3000-push-token';
const NOTIFICATION_PROMPTED_KEY = 'super3000-notification-prompted';
const AUTH_BOOTSTRAP_TIMEOUT_MS = 5000;
const AUTH_PROFILE_TIMEOUT_MS = 6000;
let bootstrapRunSeq = 0;

function resolveErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    const message = error.message.trim();
    const normalized = message.toLowerCase();

    if (
      normalized.includes('unexpected login response format') ||
      normalized.includes('token + customer/user payload') ||
      normalized.includes("cannot read property 'user'") ||
      normalized.includes('unable to extract auth token') ||
      normalized.includes('login token verification failed')
    ) {
      return 'تعذر تسجيل الدخول حالياً. تأكد من أن API يعمل على /api/v2 ثم أعد المحاولة.';
    }

    if (normalized.includes('network error') || normalized.includes('network request failed')) {
      return `تعذر الاتصال بالسيرفر (${APP_CONFIG.apiBaseUrl}). تأكد أن الهاتف والكمبيوتر على نفس الشبكة وأن Laravel يعمل على 0.0.0.0:8000.`;
    }

    return message;
  }

  return fallback;
}

interface AuthStoreState {
  user: TradeUser | null;
  token: string | null;
  pushToken: string | null;
  notice: string | null;
  isHydrated: boolean;
  isSubmitting: boolean;
  isMockSession: boolean;
  isRegisterDisabled: boolean;
  hasPromptedNotifications: boolean;
  error: string | null;
  bootstrapAuth: () => Promise<void>;
  login: (payload: LoginRequest) => Promise<void>;
  register: (payload: RegisterRequest) => Promise<boolean>;
  updateProfile: (payload: UpdateProfileRequest) => Promise<boolean>;
  logout: (options?: { remote?: boolean; clearDeviceState?: boolean }) => Promise<void>;
  setPushToken: (pushToken: string | null) => Promise<void>;
  markNotificationsPrompted: () => Promise<void>;
  clearError: () => void;
}

async function readJSON<T>(key: string): Promise<T | null> {
  const value = await AsyncStorage.getItem(key);
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function normalizeUser(user: TradeUser): TradeUser {
  const resolvedStatus = user.approvalStatus ?? user.status;
  const fallbackPermissions = {
    canViewPrices: resolvedStatus === 'approved',
    canCheckout: resolvedStatus === 'approved',
  };

  return {
    ...user,
    permissions: user.permissions ?? fallbackPermissions,
    contactName: user.contactName ?? user.name,
    companyName: user.companyName ?? user.business_name,
    approvalStatus: user.approvalStatus ?? user.status,
  };
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('Auth bootstrap timed out'));
    }, timeoutMs);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  user: null,
  token: null,
  pushToken: null,
  notice: null,
  isHydrated: false,
  isSubmitting: false,
  isMockSession: false,
  isRegisterDisabled: false,
  hasPromptedNotifications: false,
  error: null,
  async bootstrapAuth() {
    const runId = ++bootstrapRunSeq;
    const shouldIgnoreRun = (bootstrapToken: string | null): boolean => {
      if (runId !== bootstrapRunSeq) {
        return true;
      }

      const liveToken = get().token;
      return Boolean(liveToken && liveToken !== bootstrapToken);
    };

    const finalizeHydration = (pushToken: string | null, prompted: string | null): void => {
      set((state) => ({
        ...state,
        pushToken: state.pushToken ?? pushToken,
        hasPromptedNotifications: state.hasPromptedNotifications || prompted === '1',
        isHydrated: true,
      }));
    };

    try {
      const [token, , pushToken, prompted] = await withTimeout(
        Promise.all([
          getToken(),
          readJSON<TradeUser>(USER_KEY),
          AsyncStorage.getItem(PUSH_TOKEN_KEY),
          AsyncStorage.getItem(NOTIFICATION_PROMPTED_KEY),
        ]),
        AUTH_BOOTSTRAP_TIMEOUT_MS,
      );

      if (!token) {
        if (shouldIgnoreRun(null)) {
          finalizeHydration(pushToken ?? null, prompted);
          return;
        }

        useNotificationsStore.getState().reset();
        setAccessToken(null);
        set({
          token: null,
          user: null,
          pushToken: pushToken ?? null,
          hasPromptedNotifications: prompted === '1',
          isHydrated: true,
          isMockSession: false,
        });
        return;
      }

      if (shouldIgnoreRun(token)) {
        finalizeHydration(pushToken ?? null, prompted);
        return;
      }

      setAccessToken(token);
      try {
        const profile = await withTimeout(fetchCurrentUser(), AUTH_PROFILE_TIMEOUT_MS);
        const user = normalizeUser(profile.data);

        await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));

        if (shouldIgnoreRun(token)) {
          finalizeHydration(pushToken ?? null, prompted);
          return;
        }

        set({
          token,
          user,
          pushToken: pushToken ?? null,
          hasPromptedNotifications: prompted === '1',
          isHydrated: true,
          isMockSession: profile.isMock,
        });
      } catch {
        if (shouldIgnoreRun(token)) {
          finalizeHydration(pushToken ?? null, prompted);
          return;
        }

        await Promise.all([
          deleteToken(),
          AsyncStorage.removeItem(USER_KEY),
        ]);
        useNotificationsStore.getState().reset();
        setAccessToken(null);
        set({
          token: null,
          user: null,
          pushToken: pushToken ?? null,
          hasPromptedNotifications: prompted === '1',
          isHydrated: true,
          isMockSession: false,
        });
      }
    } catch {
      if (get().token) {
        set((state) => ({
          ...state,
          isHydrated: true,
        }));
        return;
      }

      useNotificationsStore.getState().reset();
      setAccessToken(null);
      set({
        token: null,
        user: null,
        pushToken: null,
        hasPromptedNotifications: false,
        isHydrated: true,
      });
    }
  },
  async login(payload) {
    set({ isSubmitting: true, error: null, notice: null });
    try {
      const response = await loginService(payload);
      const user = normalizeUser(response.data.user);

      await Promise.all([
        setToken(response.data.token),
        AsyncStorage.setItem(USER_KEY, JSON.stringify(user)),
      ]);
      setAccessToken(response.data.token);

      set({
        token: response.data.token,
        user,
        isHydrated: true,
        isSubmitting: false,
        isMockSession: response.isMock,
        notice: null,
      });
    } catch (error) {
      set({
        isSubmitting: false,
        error: resolveErrorMessage(error, 'Unable to login. Please verify credentials and try again.'),
      });
    }
  },
  async register(payload) {
    set({ isSubmitting: true, error: null, notice: null });
    try {
      const response = await registerService(payload);

      set({
        isSubmitting: false,
        notice: response.data.message,
        error: null,
      });
      return true;
    } catch (error) {
      set({
        isSubmitting: false,
        error: resolveErrorMessage(error, 'Registration failed. Please retry in a moment.'),
        notice: null,
      });
      return false;
    }
  },
  async updateProfile(payload) {
    set({ isSubmitting: true, error: null, notice: null });
    try {
      const response = await updateCurrentUserProfile(payload);
      const user = normalizeUser(response.data);

      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));

      set({
        user,
        isSubmitting: false,
        isMockSession: response.isMock,
        error: null,
        notice: null,
      });

      return true;
    } catch (error) {
      set({
        isSubmitting: false,
        error: resolveErrorMessage(error, 'Unable to update profile. Please try again.'),
        notice: null,
      });
      return false;
    }
  },
  async logout(options) {
    const shouldCallRemote = options?.remote ?? true;
    const shouldClearDeviceState = options?.clearDeviceState ?? true;

    if (shouldCallRemote) {
      await logoutRemote();
    }

    const cleanupTasks: Promise<unknown>[] = [
      deleteToken(),
      AsyncStorage.removeItem(USER_KEY),
    ];

    if (shouldClearDeviceState) {
      cleanupTasks.push(
        AsyncStorage.removeItem(PUSH_TOKEN_KEY),
        AsyncStorage.removeItem(NOTIFICATION_PROMPTED_KEY),
      );
    }

    await Promise.all(cleanupTasks);
    useNotificationsStore.getState().reset();
    setAccessToken(null);

    const currentPushToken = shouldClearDeviceState ? null : get().pushToken;
    const currentPromptedState = shouldClearDeviceState ? false : get().hasPromptedNotifications;

    set({
      token: null,
      user: null,
      pushToken: currentPushToken,
      error: null,
      notice: null,
      isMockSession: false,
      hasPromptedNotifications: currentPromptedState,
    });
  },
  async setPushToken(pushToken) {
    if (pushToken) {
      await AsyncStorage.setItem(PUSH_TOKEN_KEY, pushToken);
    } else {
      await AsyncStorage.removeItem(PUSH_TOKEN_KEY);
    }

    set({
      pushToken,
    });
  },
  async markNotificationsPrompted() {
    await AsyncStorage.setItem(NOTIFICATION_PROMPTED_KEY, '1');
    set({
      hasPromptedNotifications: true,
    });
  },
  clearError() {
    if (!get().error && !get().notice) {
      return;
    }
    set({ error: null, notice: null });
  },
}));

setUnauthorizedHandler(async () => {
  const state = useAuthStore.getState();
  if (!state.token && !state.user) {
    return;
  }

  await state.logout({
    remote: false,
    clearDeviceState: false,
  });
});
