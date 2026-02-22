import { AxiosRequestConfig } from 'axios';

import { apiClient } from '@/src/api/client';
import { API_ROUTES } from '@/src/api/routes';
import { ApiEnvelope, ApiMeta } from '@/src/api/types';

export interface BackendProduct {
  id: string | number;
  name: string;
  brand?: string | null;
  sku: string;
  description?: string | null;
  category_id: string | number;
  cover_image_url?: string | null;
  image_url?: string | null;
  images?: unknown;
  unit_label?: string | null;
  stock_qty: number;
  featured?: boolean;
  best_seller?: boolean;
  price: number;
  tier_pricing?: Array<{
    min_qty?: number | string;
    minQty?: number | string;
    unit_price?: number | string;
    unitPrice?: number | string;
    price?: number | string;
  }> | null;
  category?: {
    id: string | number;
    name: string;
    icon?: string | null;
    accentColor?: string | null;
  } | null;
}

export interface ListProductsParams {
  page?: number;
  per_page?: number;
  category_id?: string;
  q?: string;
}

export async function listProducts(
  params: ListProductsParams,
  config?: AxiosRequestConfig,
): Promise<{ items: BackendProduct[]; meta?: ApiMeta }> {
  const response = await apiClient.get<ApiEnvelope<BackendProduct[]>>(API_ROUTES.products.list, {
    ...(config ?? {}),
    params,
  });

  return {
    items: response.data.data ?? [],
    meta: response.data.meta,
  };
}

export async function getProduct(productId: string, config?: AxiosRequestConfig): Promise<BackendProduct | null> {
  const response = await apiClient.get<ApiEnvelope<BackendProduct>>(API_ROUTES.products.details(productId), config);
  return response.data.data ?? null;
}
