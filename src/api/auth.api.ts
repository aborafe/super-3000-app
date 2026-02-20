import { AxiosRequestConfig } from 'axios';

import { apiClient } from '@/src/api/client';
import { API_ROUTES } from '@/src/api/routes';
import { ApiEnvelope } from '@/src/api/types';

export interface BackendAuthUser {
  id: string | number;
  name: string;
  email?: string | null;
  phone?: string | null;
  business_name?: string | null;
  whatsapp?: string | null;
  city?: string | null;
  status?: string | null;
}

export interface BackendAuthPayload {
  token?: string;
  access_token?: string;
  user?: BackendAuthUser;
  customer?: BackendAuthUser;
}

export interface LoginApiPayload {
  email: string;
  password: string;
}

export async function login(payload: LoginApiPayload, config?: AxiosRequestConfig): Promise<BackendAuthPayload> {
  const response = await apiClient.post<ApiEnvelope<BackendAuthPayload>>(API_ROUTES.auth.login, payload, config);
  return response.data.data;
}

export async function logout(config?: AxiosRequestConfig): Promise<void> {
  await apiClient.post(API_ROUTES.auth.logout, null, {
    ...config,
    skip401Handler: true,
    skipGlobalLoader: true,
  } as AxiosRequestConfig);
}

export async function me(config?: AxiosRequestConfig): Promise<BackendAuthUser> {
  const response = await apiClient.get<ApiEnvelope<BackendAuthUser | { user: BackendAuthUser }>>(API_ROUTES.auth.me, config);
  const data = response.data.data;
  return (data as { user?: BackendAuthUser })?.user ?? (data as BackendAuthUser);
}
