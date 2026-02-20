import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { runUnauthorizedHandler } from '@/src/api/auth-session';
import { APP_CONFIG } from '@/src/constants/config';
import { getAccessToken } from '@/src/services/api/auth-token';
import { useLoadingStore } from '@/src/store/loading.store';
import { normalizeApiError } from '@/src/utils/api-error';

type InternalRequestConfig = {
  _retriedOnce?: boolean;
  skipGlobalLoader?: boolean;
  skip401Handler?: boolean;
  method?: string;
};

function rewriteApiVersion(value: string): string {
  return value.replace(/\/api\/v1(?=\/|$)/gi, '/api/v2');
}

function normalizeApiBaseUrl(baseUrl: string | undefined): string | undefined {
  if (!baseUrl) {
    return baseUrl;
  }

  const rewritten = rewriteApiVersion(baseUrl);
  try {
    const url = new URL(rewritten);
    return `${url.protocol}//${url.host}/api/v2`;
  } catch {
    return rewritten;
  }
}

function normalizeApiRequestUrl(url: string | undefined): string | undefined {
  if (!url) {
    return url;
  }

  return rewriteApiVersion(url);
}

function shouldRetryNetworkGet(error: unknown): boolean {
  const requestConfig = (error as { config?: InternalRequestConfig })?.config;
  const method = (error as { config?: { method?: string } })?.config?.method?.toUpperCase();
  const hasResponse = Boolean((error as { response?: unknown })?.response);
  const errorCode = (error as { code?: string })?.code;

  return method === 'GET' && !hasResponse && errorCode !== 'ERR_CANCELED' && !requestConfig?._retriedOnce;
}

export const apiClient = axios.create({
  baseURL: normalizeApiBaseUrl(APP_CONFIG.apiBaseUrl),
  timeout: 10000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const internalConfig = config as InternalAxiosRequestConfig & InternalRequestConfig;
  internalConfig.baseURL = normalizeApiBaseUrl(internalConfig.baseURL);
  internalConfig.url = normalizeApiRequestUrl(internalConfig.url);
  const token = getAccessToken();
  const method = internalConfig.method?.toUpperCase() ?? 'GET';
  const shouldTrackGlobalLoading = !internalConfig.skipGlobalLoader && method !== 'GET';

  if (shouldTrackGlobalLoading) {
    useLoadingStore.getState().increment();
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const internalConfig = response.config as InternalAxiosRequestConfig & InternalRequestConfig;
    const method = internalConfig.method?.toUpperCase() ?? 'GET';
    const shouldTrackGlobalLoading = !internalConfig.skipGlobalLoader && method !== 'GET';

    if (shouldTrackGlobalLoading) {
      useLoadingStore.getState().decrement();
    }
    return response;
  },
  async (error: unknown) => {
    const axiosLikeError = error as {
      config?: InternalAxiosRequestConfig & InternalRequestConfig;
      response?: unknown;
      message?: string;
      normalizedError?: unknown;
      code?: string;
    };
    const requestConfig = (axiosLikeError.config ?? {}) as InternalAxiosRequestConfig & InternalRequestConfig;
    const method = requestConfig.method?.toUpperCase() ?? 'GET';
    const shouldTrackGlobalLoading = !requestConfig.skipGlobalLoader && method !== 'GET';

    if (shouldTrackGlobalLoading) {
      useLoadingStore.getState().decrement();
    }

    if (shouldRetryNetworkGet(error)) {
      requestConfig._retriedOnce = true;
      return apiClient.request({
        ...(axiosLikeError.config ?? {}),
        _retriedOnce: true,
      } as InternalAxiosRequestConfig & InternalRequestConfig);
    }

    const normalized = normalizeApiError(error);
    axiosLikeError.message = normalized.message;
    axiosLikeError.normalizedError = normalized;

    if (__DEV__) {
      const base = requestConfig.baseURL ?? '';
      const url = requestConfig.url ?? '';
      console.warn(`[API] ${method} ${base}${url} -> ${normalized.statusCode} ${normalized.message}`);
    }

    if (normalized.isUnauthorized && !requestConfig.skip401Handler) {
      await runUnauthorizedHandler();
    }

    return Promise.reject(error);
  },
);
