import { AxiosRequestConfig } from 'axios';

import { apiClient } from '@/src/api/client';
import { API_ROUTES } from '@/src/api/routes';
import { ApiEnvelope, ApiMeta } from '@/src/api/types';

export interface BackendCategory {
  id: string | number;
  name: string;
  icon?: string | null;
  accentColor?: string | null;
  cover_image_url?: string | null;
  image_url?: string | null;
}

export async function listCategories(config?: AxiosRequestConfig): Promise<{ items: BackendCategory[]; meta?: ApiMeta }> {
  const response = await apiClient.get<ApiEnvelope<BackendCategory[]>>(API_ROUTES.categories.list, config);
  const items = [...(response.data.data ?? [])].sort((a, b) => a.name.localeCompare(b.name));

  return {
    items,
    meta: response.data.meta,
  };
}
