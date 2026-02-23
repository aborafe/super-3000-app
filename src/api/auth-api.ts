import { AxiosRequestConfig } from 'axios';

import { apiClient } from '@/src/api/client';
import { API_ROUTES } from '@/src/api/routes';
import { ApiEnvelope } from '@/src/api/types';

type UnknownRecord = Record<string, unknown>;

export interface BackendAuthUser {
  id: string | number;
  name: string;
  email?: string | null;
  phone?: string | null;
  business_name?: string | null;
  whatsapp?: string | null;
  city?: string | null;
  address?: string | null;
  status?: string | null;
  approval_status?: string | null;
  is_active?: boolean;
  permissions?: {
    can_view_prices?: boolean;
    can_checkout?: boolean;
  } | null;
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

export interface RegisterApiPayload {
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  city: string;
  address: string;
  password: string;
  password_confirmation: string;
  device_name?: string;
}

export interface BackendRegisterPayload {
  customer: BackendAuthUser;
}

export interface UpdateProfileApiPayload {
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  city: string;
  address: string;
}

function toRecord(value: unknown): UnknownRecord | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }

  return value as UnknownRecord;
}

function toNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function normalizeBearerToken(value: string): string {
  return value.toLowerCase().startsWith('bearer ') ? value.slice(7).trim() : value.trim();
}

function parseRawObject(raw: unknown): UnknownRecord | null {
  const asRecord = toRecord(raw);
  if (asRecord) {
    return asRecord;
  }

  const asString = toNonEmptyString(raw);
  if (!asString) {
    return null;
  }

  try {
    return toRecord(JSON.parse(asString));
  } catch {
    return null;
  }
}

function isLikelyAuthUser(value: unknown): value is BackendAuthUser {
  const record = toRecord(value);
  if (!record) {
    return false;
  }

  return (
    record.id !== undefined ||
    typeof record.name === 'string' ||
    typeof record.email === 'string' ||
    typeof record.phone === 'string'
  );
}

function parseEnvelopeData(raw: unknown): UnknownRecord {
  const envelope = parseRawObject(raw);
  if (!envelope) {
    throw new Error('Unexpected API response format.');
  }

  const hasEnvelopeShape =
    Object.prototype.hasOwnProperty.call(envelope, 'status') ||
    Object.prototype.hasOwnProperty.call(envelope, 'data') ||
    Object.prototype.hasOwnProperty.call(envelope, 'meta') ||
    Object.prototype.hasOwnProperty.call(envelope, 'errors');

  if (!hasEnvelopeShape) {
    return envelope;
  }

  const meta = toRecord(envelope.meta);
  const metaMessage = toNonEmptyString(meta?.message);
  const errors = Array.isArray(envelope.errors) ? envelope.errors : [];
  const firstErrorMessage = errors
    .map((entry) => toRecord(entry))
    .map((entry) => toNonEmptyString(entry?.message))
    .find((entry): entry is string => Boolean(entry));
  const responseMessage = firstErrorMessage ?? metaMessage ?? 'Request failed.';

  if (envelope.status === false) {
    throw new Error(responseMessage);
  }

  const data = toRecord(envelope.data);
  if (data) {
    return data;
  }

  throw new Error(responseMessage);
}

function parseLoginPayload(raw: unknown): BackendAuthPayload {
  const data = parseEnvelopeData(raw);
  const tokenValue = toNonEmptyString(data.token) ?? toNonEmptyString(data.access_token);

  if (!tokenValue) {
    throw new Error('Unexpected login response: missing token.');
  }

  const normalizedToken = normalizeBearerToken(tokenValue);
  const userPayload = data.customer ?? data.user;
  const user = isLikelyAuthUser(userPayload) ? userPayload : undefined;

  return {
    token: normalizedToken,
    access_token: normalizedToken,
    customer: user,
    user,
  };
}

function parseProfilePayload(raw: unknown): BackendAuthUser {
  const data = parseEnvelopeData(raw);
  const candidate = data.user ?? data.customer ?? data;

  if (!isLikelyAuthUser(candidate)) {
    throw new Error('Unexpected profile response format.');
  }

  return candidate;
}

function parseRegisterPayload(raw: unknown): BackendRegisterPayload {
  const data = parseEnvelopeData(raw);
  const candidate = data.customer ?? data.user ?? data;

  if (!isLikelyAuthUser(candidate)) {
    throw new Error('Unexpected register response format.');
  }

  return {
    customer: candidate,
  };
}

export async function login(payload: LoginApiPayload, config?: AxiosRequestConfig): Promise<BackendAuthPayload> {
  const response = await apiClient.post<ApiEnvelope<BackendAuthPayload> | UnknownRecord>(
    API_ROUTES.auth.login,
    payload,
    {
      skipGlobalLoader: true,
      ...(config ?? {}),
    } as AxiosRequestConfig,
  );

  return parseLoginPayload(response.data);
}

export async function register(payload: RegisterApiPayload, config?: AxiosRequestConfig): Promise<BackendRegisterPayload> {
  const response = await apiClient.post<ApiEnvelope<BackendRegisterPayload> | UnknownRecord>(
    API_ROUTES.auth.register,
    payload,
    {
      skipGlobalLoader: true,
      ...(config ?? {}),
    } as AxiosRequestConfig,
  );

  return parseRegisterPayload(response.data);
}

export async function logout(config?: AxiosRequestConfig): Promise<void> {
  await apiClient.post(API_ROUTES.auth.logout, null, {
    ...config,
    skip401Handler: true,
    skipGlobalLoader: true,
    suppressErrorLog: true,
  } as AxiosRequestConfig);
}

export async function me(config?: AxiosRequestConfig): Promise<BackendAuthUser> {
  const response = await apiClient.get<ApiEnvelope<BackendAuthUser | { user: BackendAuthUser }> | UnknownRecord>(
    API_ROUTES.auth.me,
    {
      skipGlobalLoader: true,
      ...(config ?? {}),
    } as AxiosRequestConfig,
  );

  return parseProfilePayload(response.data);
}

export async function updateMe(payload: UpdateProfileApiPayload, config?: AxiosRequestConfig): Promise<BackendAuthUser> {
  const response = await apiClient.patch<ApiEnvelope<BackendAuthUser | { user: BackendAuthUser }> | UnknownRecord>(
    API_ROUTES.auth.me,
    payload,
    {
      skipGlobalLoader: true,
      ...(config ?? {}),
    } as AxiosRequestConfig,
  );

  return parseProfilePayload(response.data);
}
