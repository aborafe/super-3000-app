import { CartLineItem } from '@/src/types/cart';
import { CheckoutRequest, Order } from '@/src/types/order';
import { createOrder as createOrderCanonical, getOrders } from '@/src/services/orders';

interface CreateOrderRequest {
  items: CartLineItem[];
  totalAmount: number;
  checkout: CheckoutRequest;
  idempotencyKey?: string;
}

export async function fetchOrders(): Promise<Order[]> {
  const result = await getOrders();
  return result.data.items;
}

export async function createOrder(payload: CreateOrderRequest): Promise<Order> {
  const result = await createOrderCanonical(payload);
  return result.data;
}
