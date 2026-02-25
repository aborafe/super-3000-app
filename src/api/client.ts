import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { runUnauthorizedHandler } from '@/src/api/auth-session';
import { APP_CONFIG } from '@/src/constants/config';
import { getAccessToken } from '@/src/services/api/auth-token';
import { useLoadingStore } from '@/src/store/loading.store';
import { normalizeApiError } from '@/src/utils/api-error';

type InternalRequestConfig = {
  _retriedOnce?: boolean;
  _retriedWithBaseFallback?: boolean;
  skipGlobalLoader?: boolean;
  skip401Handler?: boolean;
  suppressErrorLog?: boolean;
  method?: string;
};

let sessionValidationInFlight: Promise<boolean> | null = null;

function applyAuthorizationHeader(
  config: InternalAxiosRequestConfig & InternalRequestConfig,
  token: string | null,
): void {
  const nextValue = token ? `Bearer ${token}` : null;
  const headers = config.headers as
    | (Record<string, unknown> & { set?: (name: string, value: string) => void; delete?: (name: string) => void })
    | undefined;

  if (headers?.set) {
    if (nextValue) {
      headers.set('Authorization', nextValue);
    } else if (headers.delete) {
      headers.delete('Authorization');
    } else {
      delete headers.Authorization;
      delete headers.authorization;
    }
    return;
  }

  const normalizedHeaders = {
    ...((headers as Record<string, string | number | boolean | null | undefined> | undefined) ?? {}),
  } as Record<string, string | number | boolean | null | undefined>;

  if (nextValue) {
    normalizedHeaders.Authorization = nextValue;
  } else {
    delete normalizedHeaders.Authorization;
    delete normalizedHeaders.authorization;
  }

  config.headers = normalizedHeaders as InternalAxiosRequestConfig['headers'];
}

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

const apiBaseCandidates = (() => {
  const candidates = Array.isArray(APP_CONFIG.apiBaseUrls) ? APP_CONFIG.apiBaseUrls : [APP_CONFIG.apiBaseUrl];
  return [...new Set(candidates.map((candidate) => normalizeApiBaseUrl(candidate)).filter((candidate): candidate is string => Boolean(candidate)))];
})();

let activeApiBaseUrl = apiBaseCandidates[0] ?? normalizeApiBaseUrl(APP_CONFIG.apiBaseUrl);

function setActiveApiBaseUrl(baseUrl: string | undefined): void {
  const normalized = normalizeApiBaseUrl(baseUrl);
  if (!normalized) {
    return;
  }

  activeApiBaseUrl = normalized;
}

function pickFallbackApiBase(currentBaseUrl: string | undefined): string | null {
  const normalizedCurrent = normalizeApiBaseUrl(currentBaseUrl);
  const filtered = normalizedCurrent ? apiBaseCandidates.filter((candidate) => candidate !== normalizedCurrent) : apiBaseCandidates;
  if (filtered.length === 0) {
    return null;
  }

  const preferred = filtered.find((candidate) => candidate !== activeApiBaseUrl);
  return preferred ?? filtered[0] ?? null;
}

function shouldRetryNetworkGet(error: unknown): boolean {
  const requestConfig = (error as { config?: InternalRequestConfig })?.config;
  const method = (error as { config?: { method?: string } })?.config?.method?.toUpperCase();
  const hasResponse = Boolean((error as { response?: unknown })?.response);
  const errorCode = (error as { code?: string })?.code;

  return method === 'GET' && !hasResponse && errorCode !== 'ERR_CANCELED' && !requestConfig?._retriedOnce;
}

function normalizeRequestPath(url: string | undefined): string {
  return normalizeApiRequestUrl(url)?.toLowerCase() ?? '';
}

function isSessionProbeRequest(url: string | undefined): boolean {
  const path = normalizeRequestPath(url);
  return path === '/me' || path.endsWith('/me');
}

function shouldRetryWithFallbackBase(
  error: unknown,
  config: InternalAxiosRequestConfig & InternalRequestConfig,
): boolean {
  const method = config.method?.toUpperCase() ?? 'GET';
  const hasResponse = Boolean((error as { response?: unknown })?.response);
  const errorCode = (error as { code?: string })?.code;
  if (hasResponse || errorCode === 'ERR_CANCELED' || config._retriedWithBaseFallback) {
    return false;
  }

  if (method === 'GET') {
    return true;
  }

  const path = normalizeRequestPath(config.url);
  return path.endsWith('/auth/login') || path.endsWith('/auth/register') || isSessionProbeRequest(path);
}

async function validateActiveSession(): Promise<boolean> {
  const token = getAccessToken();
  if (!token) {
    return false;
  }

  if (sessionValidationInFlight) {
    return sessionValidationInFlight;
  }

  sessionValidationInFlight = apiClient
    .get('/me', {
      skipGlobalLoader: true,
      skip401Handler: true,
      suppressErrorLog: true,
    } as InternalAxiosRequestConfig & InternalRequestConfig)
    .then(() => true)
    .catch(() => false)
    .finally(() => {
      sessionValidationInFlight = null;
    });

  return sessionValidationInFlight;
}

export const apiClient = axios.create({
  baseURL: activeApiBaseUrl,
  timeout: 10000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const internalConfig = config as InternalAxiosRequestConfig & InternalRequestConfig;
  internalConfig.baseURL = normalizeApiBaseUrl(internalConfig.baseURL ?? activeApiBaseUrl ?? APP_CONFIG.apiBaseUrl);
  internalConfig.url = normalizeApiRequestUrl(internalConfig.url);
  const token = getAccessToken();
  const method = internalConfig.method?.toUpperCase() ?? 'GET';
  const shouldTrackGlobalLoading = !internalConfig.skipGlobalLoader && method !== 'GET';

  if (shouldTrackGlobalLoading) {
    useLoadingStore.getState().increment();
  }

  applyAuthorizationHeader(internalConfig, token);

  return config;
});

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const internalConfig = response.config as InternalAxiosRequestConfig & InternalRequestConfig;
    const method = internalConfig.method?.toUpperCase() ?? 'GET';
    const shouldTrackGlobalLoading = !internalConfig.skipGlobalLoader && method !== 'GET';
    setActiveApiBaseUrl(internalConfig.baseURL);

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

    if (shouldRetryWithFallbackBase(error, requestConfig)) {
      const fallbackBase = pickFallbackApiBase(requestConfig.baseURL);
      if (fallbackBase) {
        requestConfig._retriedWithBaseFallback = true;

        if (__DEV__) {
          const requestedUrl = requestConfig.url ?? '';
          console.warn(`[API] Switching base URL to ${fallbackBase} for ${method} ${requestedUrl}`);
        }

        return apiClient.request({
          ...(axiosLikeError.config ?? {}),
          baseURL: fallbackBase,
          _retriedWithBaseFallback: true,
          _retriedOnce: true,
        } as InternalAxiosRequestConfig & InternalRequestConfig);
      }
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

    if (__DEV__ && !requestConfig.suppressErrorLog && !normalized.isUnauthorized) {
      const base = requestConfig.baseURL ?? '';
      const url = requestConfig.url ?? '';
      console.warn(`[API] ${method} ${base}${url} -> ${normalized.statusCode} ${normalized.message}`);
    }

    if (normalized.isUnauthorized && !requestConfig.skip401Handler) {
      const hasToken = Boolean(getAccessToken());
      if (hasToken) {
        const shouldInvalidateSession = isSessionProbeRequest(requestConfig.url)
          ? true
          : !(await validateActiveSession());

        if (shouldInvalidateSession) {
          await runUnauthorizedHandler();
        }
      }
    }

    return Promise.reject(error);
  },
);
