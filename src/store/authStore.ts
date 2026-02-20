import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { setUnauthorizedHandler } from '@/src/api/auth-session';
import { APP_CONFIG } from '@/src/constants/config';
import {
  fetchCurrentUser,
  deleteToken,
  getToken,
  login as loginService,
  logoutRemote,
  register as registerService,
  setToken,
} from '@/src/services/auth';
import { setAccessToken } from '@/src/services/api/auth-token';
import { LoginRequest, RegisterRequest, TradeUser } from '@/src/types/auth';
import { useNotificationsStore } from '@/src/store/notifications.store';

const USER_KEY = 'super3000-user';
const PUSH_TOKEN_KEY = 'super3000-push-token';
const NOTIFICATION_PROMPTED_KEY = 'super3000-notification-prompted';

function resolveErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message;
  }

  return fallback;
}

interface AuthStoreState {
  user: TradeUser | null;
  token: string | null;
  pushToken: string | null;
  isHydrated: boolean;
  isSubmitting: boolean;
  isMockSession: boolean;
  isRegisterDisabled: boolean;
  hasPromptedNotifications: boolean;
  error: string | null;
  bootstrapAuth: () => Promise<void>;
  login: (payload: LoginRequest) => Promise<void>;
  register: (payload: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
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
  return {
    ...user,
    contactName: user.contactName ?? user.name,
    companyName: user.companyName ?? user.business_name,
    approvalStatus: user.approvalStatus ?? user.status,
  };
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  user: null,
  token: null,
  pushToken: null,
  isHydrated: false,
  isSubmitting: false,
  isMockSession: false,
  isRegisterDisabled: APP_CONFIG.disableRegister,
  hasPromptedNotifications: false,
  error: null,
  async bootstrapAuth() {
    try {
      const [token, , pushToken, prompted] = await Promise.all([
        getToken(),
        readJSON<TradeUser>(USER_KEY),
        AsyncStorage.getItem(PUSH_TOKEN_KEY),
        AsyncStorage.getItem(NOTIFICATION_PROMPTED_KEY),
      ]);

      if (!token) {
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

      setAccessToken(token);
      try {
        const profile = await fetchCurrentUser();
        const user = normalizeUser(profile.data);

        await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));

        set({
          token,
          user,
          pushToken: pushToken ?? null,
          hasPromptedNotifications: prompted === '1',
          isHydrated: true,
          isMockSession: profile.isMock,
        });
      } catch {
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
    set({ isSubmitting: true, error: null });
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
        isSubmitting: false,
        isMockSession: response.isMock,
      });
    } catch (error) {
      set({
        isSubmitting: false,
        error: resolveErrorMessage(error, 'Unable to login. Please verify credentials and try again.'),
      });
    }
  },
  async register(payload) {
    if (APP_CONFIG.disableRegister) {
      set({
        error: 'Registration is disabled in this environment.',
      });
      return;
    }

    set({ isSubmitting: true, error: null });
    try {
      const response = await registerService(payload);
      const user = normalizeUser(response.data.user);

      await Promise.all([
        setToken(response.data.token),
        AsyncStorage.setItem(USER_KEY, JSON.stringify(user)),
      ]);
      setAccessToken(response.data.token);

      set({
        token: response.data.token,
        user,
        isSubmitting: false,
        isMockSession: response.isMock,
      });
    } catch (error) {
      set({
        isSubmitting: false,
        error: resolveErrorMessage(error, 'Registration failed. Please retry in a moment.'),
      });
    }
  },
  async logout() {
    await logoutRemote();

    await Promise.all([
      deleteToken(),
      AsyncStorage.removeItem(USER_KEY),
      AsyncStorage.removeItem(PUSH_TOKEN_KEY),
      AsyncStorage.removeItem(NOTIFICATION_PROMPTED_KEY),
    ]);
    useNotificationsStore.getState().reset();
    setAccessToken(null);
    set({
      token: null,
      user: null,
      pushToken: null,
      error: null,
      isMockSession: false,
      hasPromptedNotifications: false,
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
    if (!get().error) {
      return;
    }
    set({ error: null });
  },
}));

setUnauthorizedHandler(async () => {
  const state = useAuthStore.getState();
  if (!state.token && !state.user) {
    return;
  }

  await state.logout();
});
