import Constants from 'expo-constants';
import { Platform } from 'react-native';

interface PushRegistrationResult {
  granted: boolean;
  token: string | null;
}

function hasAndroidFirebaseConfig(): boolean {
  const expoConfig = Constants.expoConfig as { android?: { googleServicesFile?: string } } | null;
  return Boolean(expoConfig?.android?.googleServicesFile);
}

export async function registerForPushNotifications(): Promise<PushRegistrationResult> {
  try {
    const isExpoGo = Constants.appOwnership === 'expo';

    if (isExpoGo) {
      console.info('Push registration skipped: Expo Go/development runtime does not support remote push delivery.');
      return {
        granted: false,
        token: null,
      };
    }

    if (Platform.OS === 'android' && !hasAndroidFirebaseConfig()) {
      console.info('Push registration skipped: Android Firebase config (google-services.json) is missing.');
      return {
        granted: false,
        token: null,
      };
    }

    const Notifications = await import('expo-notifications');

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const current = await Notifications.getPermissionsAsync();
    let finalStatus = current.status;

    if (finalStatus !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
    }

    if (finalStatus !== 'granted') {
      return {
        granted: false,
        token: null,
      };
    }

    const envProjectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID?.trim();
    const projectId = envProjectId || Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
    if (!projectId) {
      return {
        granted: true,
        token: null,
      };
    }

    const pushToken = await Notifications.getExpoPushTokenAsync({ projectId });
    return {
      granted: true,
      token: pushToken.data,
    };
  } catch (error) {
    console.warn('Push registration failed safely:', error);
    return {
      granted: false,
      token: null,
    };
  }
}
