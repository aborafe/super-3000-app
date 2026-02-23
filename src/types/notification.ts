import { OrderStatus } from '@/src/types/order';

export type AppNotificationKind = 'order_status_changed' | 'order_payment' | 'new_order' | 'message' | 'generic';

export interface AppNotification {
  id: string;
  kind: AppNotificationKind;
  title: string;
  body: string;
  createdAt: string;
  readAt: string | null;
  notificationType?: string;
  senderName?: string;
  subject?: string;
  data?: Record<string, unknown>;
  orderId?: string;
  orderNumber?: string;
  previousStatus?: OrderStatus;
  nextStatus?: OrderStatus;
  paymentAmount?: number;
  dueBefore?: number;
  dueAfter?: number;
  route?: string;
}

export interface RemoteNotificationInput {
  id?: string;
  title?: string | null;
  body?: string | null;
  data?: Record<string, unknown>;
  createdAt?: string;
}
