import { AxiosRequestConfig } from 'axios';

import { apiClient } from '@/src/api/client';
import { API_ROUTES } from '@/src/api/routes';
import { ApiEnvelope, ApiMeta } from '@/src/api/types';

export interface BackendOrderProduct {
  id: string | number;
  name: string;
  sku: string;
}

export interface BackendOrderItem {
  id: string | number;
  product_id: string | number;
  qty: number;
  price: number;
  product?: BackendOrderProduct | null;
}

export interface BackendOrder {
  id: string | number;
  order_no: string;
  status: string;
  total: number;
  created_at: string;
  items: BackendOrderItem[];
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
  phone?: string;
  whatsapp?: string;
  email?: string;
  address?: string;
  notes?: string;
  checkout?: {
    phone?: string;
    whatsapp?: string;
    email?: string;
    address?: string;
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
