import { CartLineItem } from '@/src/types/cart';

export type OrderStatus = 'pending' | 'approved' | 'shipped' | 'completed' | 'cancelled';

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  items: CartLineItem[];
  totalAmount: number;
  currency: string;
}

export interface CheckoutRequest {
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  notes?: string;
}
