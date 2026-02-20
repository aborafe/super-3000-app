import { AxiosRequestConfig } from 'axios';

import { apiClient } from '@/src/api/client';
import { API_ROUTES } from '@/src/api/routes';
import { ApiEnvelope, ApiMeta } from '@/src/api/types';

export interface BackendNotification {
  id: string | number;
  type?: string | null;
  title?: string | null;
  body?: string | null;
  message?: string | null;
  data?: Record<string, unknown> | null;
  read_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface NotificationRealtimeMeta {
  channel?: string | null;
}

export interface NotificationApiMeta extends ApiMeta {
  realtime?: NotificationRealtimeMeta;
}

export async function listNotifications(
  config?: AxiosRequestConfig,
): Promise<{ items: BackendNotification[]; meta?: NotificationApiMeta }> {
  const response = await apiClient.get<ApiEnvelope<BackendNotification[]>>(API_ROUTES.notifications.list, {
    ...config,
    skipGlobalLoader: true,
  } as AxiosRequestConfig);

  return {
    items: Array.isArray(response.data.data) ? response.data.data : [],
    meta: response.data.meta as NotificationApiMeta | undefined,
  };
}

export async function getUnreadNotificationsCount(config?: AxiosRequestConfig): Promise<number> {
  const response = await apiClient.get<ApiEnvelope<{ unread_count?: number; count?: number } | number>>(
    API_ROUTES.notifications.unreadCount,
    {
      ...config,
      skipGlobalLoader: true,
    } as AxiosRequestConfig,
  );

  const data = response.data.data;
  if (typeof data === 'number' && Number.isFinite(data)) {
    return Math.max(0, data);
  }

  if (data && typeof data === 'object') {
    const count = data.unread_count ?? data.count ?? 0;
    if (Number.isFinite(Number(count))) {
      return Math.max(0, Number(count));
    }
  }

  return 0;
}

export async function markNotificationRead(notificationId: string, config?: AxiosRequestConfig): Promise<void> {
  await apiClient.patch(
    API_ROUTES.notifications.read(notificationId),
    {},
    {
      ...config,
      skipGlobalLoader: true,
    } as AxiosRequestConfig,
  );
}

export async function markAllNotificationsRead(config?: AxiosRequestConfig): Promise<void> {
  await apiClient.patch(
    API_ROUTES.notifications.readAll,
    {},
    {
      ...config,
      skipGlobalLoader: true,
    } as AxiosRequestConfig,
  );
}
