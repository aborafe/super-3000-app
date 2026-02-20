import { OrderStatus } from '@/src/types/order';

export type AppNotificationKind = 'order_status_changed' | 'generic';

export interface AppNotification {
  id: string;
  kind: AppNotificationKind;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  orderId?: string;
  orderNumber?: string;
  previousStatus?: OrderStatus;
  nextStatus?: OrderStatus;
  route?: string;
}

export interface RemoteNotificationInput {
  id?: string;
  title?: string | null;
  body?: string | null;
  data?: Record<string, unknown>;
  createdAt?: string;
}
