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

function isOrderPaymentKind(typeValue?: string): boolean {
  if (!typeValue) {
    return false;
  }

  const normalized = typeValue.toLowerCase();
  return normalized.includes('payment') && normalized.includes('order');
}

function isNewOrderKind(typeValue?: string): boolean {
  if (!typeValue) {
    return false;
  }

  return typeValue.toLowerCase().includes('new_order');
}

function isMessageKind(typeValue?: string): boolean {
  if (!typeValue) {
    return false;
  }

  const normalized = typeValue.toLowerCase();
  return normalized.includes('admin_message') || normalized === 'message';
}

function resolveNotificationKind(
  rawType: string | undefined,
  hasOrderId: boolean,
  hasNextStatus: boolean,
): AppNotification['kind'] {
  if (isOrderStatusKind(rawType) || hasNextStatus) {
    return 'order_status_changed';
  }

  if (isOrderPaymentKind(rawType)) {
    return 'order_payment';
  }

  if (isNewOrderKind(rawType)) {
    return 'new_order';
  }

  if (isMessageKind(rawType)) {
    return 'message';
  }

  if (hasOrderId) {
    return 'new_order';
  }

  return 'generic';
}

function titleFallbackForKind(kind: AppNotification['kind']): string {
  if (kind === 'order_status_changed') {
    return 'Order status updated';
  }
  if (kind === 'order_payment') {
    return 'Payment update';
  }
  if (kind === 'new_order') {
    return 'New order';
  }
  if (kind === 'message') {
    return 'Message';
  }
  return 'Notification';
}

function dataPayloadFromRecord(data: Record<string, unknown>): Record<string, unknown> | undefined {
  return Object.keys(data).length > 0 ? data : undefined;
}

function toNumberValue(value: unknown): number | undefined {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : undefined;
}

function mapBackendNotification(item: BackendNotification): AppNotification {
  const record = item as unknown as Record<string, unknown>;
  const data = toRecord(record.data) ?? {};
  const typeValue = toStringValue(record.type);
  const orderId = parseOrderIdFromNotificationData(data);
  const orderNumber = pickString(data, ['order_no', 'orderNumber', 'order_number']);
  const nextStatus = toOrderStatus(data.status ?? data.next_status ?? data.to_status ?? data.to);
  const previousStatus = toOrderStatus(data.previous_status ?? data.from_status ?? data.old_status ?? data.from);
  const paymentAmount = toNumberValue(data.payment_amount ?? data.paymentAmount);
  const dueBefore = toNumberValue(data.due_before ?? data.dueBefore);
  const dueAfter = toNumberValue(data.due_after ?? data.dueAfter ?? data.remaining_due ?? data.due_amount);
  const route = parseRouteFromNotificationData(data);
  const notificationType = pickString(data, ['type', 'notification_type']) ?? typeValue;
  const kind = resolveNotificationKind(notificationType, Boolean(orderId), Boolean(nextStatus));
  const senderName = pickString(data, ['sender_name', 'senderName', 'sender', 'from_name', 'from']);
  const subject = pickString(data, ['subject', 'topic']) || pickString(data, ['message', 'body']);

  return {
    id: toStringValue(record.id) ?? `api-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    title:
      toStringValue(record.title) ||
      pickString(data, ['title']) ||
      titleFallbackForKind(kind),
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
    paymentAmount,
    dueBefore,
    dueAfter,
    route,
    notificationType,
    senderName,
    subject,
    data: dataPayloadFromRecord(data),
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
  const nextStatus = toOrderStatus(
    notificationData.status ?? notificationData.next_status ?? notificationData.to_status ?? notificationData.to,
  );
  const previousStatus = toOrderStatus(
    notificationData.previous_status ?? notificationData.from_status ?? notificationData.old_status ?? notificationData.from,
  );
  const paymentAmount = toNumberValue(notificationData.payment_amount ?? notificationData.paymentAmount);
  const dueBefore = toNumberValue(notificationData.due_before ?? notificationData.dueBefore);
  const dueAfter = toNumberValue(
    notificationData.due_after ?? notificationData.dueAfter ?? notificationData.remaining_due ?? notificationData.due_amount,
  );
  const route = parseRouteFromNotificationData(notificationData);
  const notificationType = toStringValue(root.type) ?? toStringValue(notificationData.type) ?? eventName;
  const kind = resolveNotificationKind(notificationType, Boolean(orderId), Boolean(nextStatus));
  const senderName = pickString(notificationData, ['sender_name', 'senderName', 'sender', 'from_name', 'from']);
  const subject = pickString(notificationData, ['subject', 'topic']) || pickString(notificationData, ['message', 'body']);

  return {
    id:
      toStringValue(root.id) ??
      toStringValue(notificationData.id) ??
      `realtime-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    title:
      toStringValue(root.title) ||
      toStringValue(notificationData.title) ||
      titleFallbackForKind(kind),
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
    paymentAmount,
    dueBefore,
    dueAfter,
    route,
    notificationType,
    senderName,
    subject,
    data: dataPayloadFromRecord(notificationData),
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
