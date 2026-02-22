import { CartLineItem } from '@/src/types/cart';

export type OrderStatus = 'pending' | 'approved' | 'shipped' | 'completed' | 'cancelled';

export interface OrderInvoice {
  subtotal: number;
  adjustmentsTotal: number;
  total: number;
  paidAmount: number;
  dueAmount: number;
  discount: number;
  deliveryFee: number;
}

export interface OrderPayment {
  id: string;
  amount: number;
  method?: string;
  status?: string;
  paidAt?: string | null;
}

export interface OrderContactSnapshot {
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  whatsapp?: string;
  address?: string;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  items: CartLineItem[];
  totalAmount: number;
  currency: string;
  invoice: OrderInvoice;
  payments: OrderPayment[];
  contact: OrderContactSnapshot;
}

export interface CheckoutRequest {
  name?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  city?: string;
  address?: string;
  shippingAddress?: string;
  billingAddress?: string;
  billingPaymentMethod?: string;
  notes?: string;
}
