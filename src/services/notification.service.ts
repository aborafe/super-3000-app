import {
  BackendNotification,
  getUnreadNotificationsCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  NotificationApiMeta,
} from '@/src/api';
import { APP_CONFIG } from '@/src/constants/config';
import { ServiceResult } from '@/src/services/api';
import { AppNotification } from '@/src/types/notification';
import {
  parseOrderIdFromNotificationData,
  parseRouteFromNotificationData,
  pickString,
  safeIsoDate,
  toOrderStatus,
  toRecord,
  toStringValue,
} from '@/src/utils/notification';

interface NotificationsSnapshot {
  items: AppNotification[];
  realtimeChannel: string | null;
}

function sortByCreatedDesc(items: AppNotification[]): AppNotification[] {
  return [...items].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

function isOrderStatusKind(typeValue?: string): boolean {
  if (!typeValue) {
    return false;
  }

  const normalized = typeValue.toLowerCase();
  return normalized.includes('order') && normalized.includes('status');
}

function mapBackendNotification(item: BackendNotification): AppNotification {
  const record = item as unknown as Record<string, unknown>;
  const data = toRecord(record.data) ?? {};
  const typeValue = toStringValue(record.type);
  const orderId = parseOrderIdFromNotificationData(data);
  const orderNumber = pickString(data, ['order_no', 'orderNumber', 'order_number']);
  const nextStatus = toOrderStatus(data.status ?? data.next_status ?? data.to_status);
  const previousStatus = toOrderStatus(data.previous_status ?? data.from_status ?? data.old_status);
  const route = parseRouteFromNotificationData(data);

  const kind =
    (isOrderStatusKind(typeValue) || orderId || nextStatus ? 'order_status_changed' : 'generic') satisfies AppNotification['kind'];

  return {
    id: toStringValue(record.id) ?? `api-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    title:
      toStringValue(record.title) ||
      pickString(data, ['title']) ||
      (kind === 'order_status_changed' ? 'Order status updated' : 'Notification'),
    body:
      toStringValue(record.body) ||
      toStringValue(record.message) ||
      pickString(data, ['message', 'body']) ||
      'You have a new update.',
    createdAt: safeIsoDate(toStringValue(record.created_at) ?? toStringValue(record.createdAt)),
    readAt: toStringValue(record.read_at) ?? toStringValue(record.readAt) ?? null,
    orderId,
    orderNumber,
    previousStatus,
    nextStatus,
    route,
  };
}

function extractRealtimeChannel(meta?: NotificationApiMeta): string | null {
  const metaRecord = toRecord(meta);
  const realtime = toRecord(metaRecord?.realtime);
  const channel = toStringValue(realtime?.channel);
  return channel ?? null;
}

function mapRealtimePayload(payload: unknown, eventName?: string): AppNotification | null {
  const root = toRecord(payload);
  if (!root) {
    return null;
  }

  const nestedNotification = toRecord(root.notification);
  if (nestedNotification?.id) {
    return mapBackendNotification(nestedNotification as unknown as BackendNotification);
  }

  const nestedData = toRecord(root.data);
  if (nestedData?.id && nestedData?.created_at) {
    return mapBackendNotification(nestedData as unknown as BackendNotification);
  }

  const notificationData = nestedData ?? root;
  const orderId = parseOrderIdFromNotificationData(notificationData);
  const orderNumber = pickString(notificationData, ['order_no', 'orderNumber', 'order_number']);
  const nextStatus = toOrderStatus(notificationData.status ?? notificationData.next_status ?? notificationData.to_status);
  const previousStatus = toOrderStatus(
    notificationData.previous_status ?? notificationData.from_status ?? notificationData.old_status,
  );
  const route = parseRouteFromNotificationData(notificationData);
  const rawType = toStringValue(root.type) ?? toStringValue(notificationData.type) ?? eventName;
  const kind =
    (isOrderStatusKind(rawType) || orderId || nextStatus ? 'order_status_changed' : 'generic') satisfies AppNotification['kind'];

  return {
    id:
      toStringValue(root.id) ??
      toStringValue(notificationData.id) ??
      `realtime-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    title:
      toStringValue(root.title) ||
      toStringValue(notificationData.title) ||
      (kind === 'order_status_changed' ? 'Order status updated' : 'Notification'),
    body:
      toStringValue(root.body) ||
      toStringValue(root.message) ||
      toStringValue(notificationData.body) ||
      toStringValue(notificationData.message) ||
      'You have a new update.',
    createdAt: safeIsoDate(toStringValue(root.created_at) ?? toStringValue(root.createdAt)),
    readAt: toStringValue(root.read_at) ?? toStringValue(root.readAt) ?? null,
    orderId,
    orderNumber,
    previousStatus,
    nextStatus,
    route,
  };
}

export async function fetchNotificationsSnapshot(
  signal?: AbortSignal,
): Promise<ServiceResult<NotificationsSnapshot>> {
  if (APP_CONFIG.useMockApi) {
    return {
      data: {
        items: [],
        realtimeChannel: null,
      },
      isMock: true,
    };
  }

  try {
    const response = await listNotifications(signal ? { signal } : undefined);
    const items = sortByCreatedDesc(response.items.map(mapBackendNotification));

    return {
      data: {
        items,
        realtimeChannel: extractRealtimeChannel(response.meta),
      },
      isMock: false,
    };
  } catch {
    return {
      data: {
        items: [],
        realtimeChannel: null,
      },
      isMock: false,
    };
  }
}

export async function fetchUnreadCount(signal?: AbortSignal): Promise<ServiceResult<{ count: number }>> {
  if (APP_CONFIG.useMockApi) {
    return {
      data: { count: 0 },
      isMock: true,
    };
  }

  try {
    const count = await getUnreadNotificationsCount(signal ? { signal } : undefined);
    return {
      data: { count },
      isMock: false,
    };
  } catch {
    return {
      data: { count: 0 },
      isMock: false,
    };
  }
}

export async function markNotificationAsRead(notificationId: string): Promise<ServiceResult<{ success: true }>> {
  if (!APP_CONFIG.useMockApi) {
    try {
      await markNotificationRead(notificationId);
    } catch {
      return {
        data: { success: true },
        isMock: false,
      };
    }
    return {
      data: { success: true },
      isMock: false,
    };
  }

  return {
    data: { success: true },
    isMock: true,
  };
}

export async function markAllAsRead(): Promise<ServiceResult<{ success: true }>> {
  if (!APP_CONFIG.useMockApi) {
    try {
      await markAllNotificationsRead();
    } catch {
      return {
        data: { success: true },
        isMock: false,
      };
    }
    return {
      data: { success: true },
      isMock: false,
    };
  }

  return {
    data: { success: true },
    isMock: true,
  };
}

export function buildNotificationFromRealtimePayload(payload: unknown, eventName?: string): AppNotification | null {
  return mapRealtimePayload(payload, eventName);
}
