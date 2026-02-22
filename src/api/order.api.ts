import { AxiosRequestConfig } from 'axios';

import { apiClient } from '@/src/api/client';
import { API_ROUTES } from '@/src/api/routes';
import { ApiEnvelope, ApiMeta } from '@/src/api/types';

export interface BackendOrderProduct {
  id: string | number;
  name: string;
  sku: string;
  cover_image_url?: string | null;
  unit_label?: string | null;
}

export interface BackendOrderItem {
  id: string | number;
  product_id: string | number;
  qty: number;
  price: number;
  line_total?: number;
  product?: BackendOrderProduct | null;
}

export interface BackendOrderPayment {
  id: string | number;
  amount: number;
  method?: string | null;
  status?: string | null;
  paid_at?: string | null;
}

export interface BackendOrderFinancials {
  subtotal?: number;
  adjustments_total?: number;
  total?: number;
  paid_amount?: number;
  due_amount?: number;
}

export interface BackendOrderContactSnapshot {
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  whatsapp?: string;
  address?: string;
  notes?: string;
}

export interface BackendOrder {
  id: string | number;
  order_no: string;
  status: string;
  subtotal?: number;
  total: number;
  total_with_adjustments?: number;
  adjustments_total?: number;
  paid_amount?: number;
  due_amount?: number;
  financials?: BackendOrderFinancials | null;
  invoice_adjustments?: {
    discount?: number;
    delivery_fee?: number;
    [key: string]: unknown;
  } | null;
  currency?: string | null;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  customer_city?: string;
  customer_whatsapp?: string;
  customer_address?: string;
  customer_notes?: string;
  contact_snapshot?: BackendOrderContactSnapshot | null;
  shipping_address?: {
    address_line_1?: string;
    city?: string;
    [key: string]: unknown;
  } | null;
  billing_address?: {
    address_line_1?: string;
    city?: string;
    [key: string]: unknown;
  } | null;
  billing_payment_method?: string | null;
  created_at?: string | null;
  items: BackendOrderItem[];
  payments?: BackendOrderPayment[];
}

export interface ListOrdersParams {
  page?: number;
  per_page?: number;
}

export interface CreateOrderPayload {
  items: {
    productId: number;
    quantity: number;
    product_id?: number;
    qty?: number;
  }[];
  name?: string;
  phone?: string;
  whatsapp?: string;
  email?: string;
  city?: string;
  address?: string;
  notes?: string;
  shipping_address?: {
    address_line_1?: string;
    city?: string;
  };
  billing_address?: {
    address_line_1?: string;
    city?: string;
  };
  billing_payment_method?: string;
  checkout?: {
    name?: string;
    phone?: string;
    whatsapp?: string;
    email?: string;
    city?: string;
    address?: string;
    shippingAddress?: string;
    billingAddress?: string;
    billing_payment_method?: string;
    notes?: string;
  };
}

export async function listOrders(
  params: ListOrdersParams,
  config?: AxiosRequestConfig,
): Promise<{ items: BackendOrder[]; meta?: ApiMeta }> {
  const response = await apiClient.get<ApiEnvelope<BackendOrder[]>>(API_ROUTES.orders.list, {
    ...(config ?? {}),
    params,
  });

  return {
    items: response.data.data ?? [],
    meta: response.data.meta,
  };
}

export async function getOrder(orderId: string, config?: AxiosRequestConfig): Promise<BackendOrder | null> {
  const response = await apiClient.get<ApiEnvelope<BackendOrder>>(API_ROUTES.orders.details(orderId), config);
  return response.data.data ?? null;
}

export async function createOrder(payload: CreateOrderPayload, config?: AxiosRequestConfig): Promise<BackendOrder> {
  const response = await apiClient.post<ApiEnvelope<BackendOrder>>(API_ROUTES.orders.create, payload, config);
  return response.data.data;
}
