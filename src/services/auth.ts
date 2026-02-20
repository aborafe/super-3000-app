import * as SecureStore from 'expo-secure-store';

import {
  BackendAuthPayload,
  BackendAuthUser,
  login as loginApi,
  logout as logoutApi,
  me as meApi,
} from '@/src/api/auth.api';
import { API_ROUTES } from '@/src/api/routes';
import { APP_CONFIG } from '@/src/constants/config';
import { ServiceResult, api } from '@/src/services/api';
import { withDelay } from '@/src/services/helpers';
import { AuthPayload, LoginRequest, RegisterRequest, TradeUser } from '@/src/types/auth';

const TOKEN_KEY = 'auth_token';

function inferStatus(identifier: string): TradeUser['status'] {
  const normalized = identifier.toLowerCase();
  if (normalized.includes('approved') || normalized.includes('fleet') || normalized.endsWith('00')) {
    return 'approved';
  }

  return 'pending';
}

function normalizePhone(value: string | undefined): string {
  if (!value) {
    return '+10000000000';
  }

  const digits = value.replace(/\D/g, '');
  if (digits.length >= 8) {
    return `+${digits}`;
  }
  return '+10000000000';
}

function companyFromEmail(email: string | undefined): string {
  if (!email || !email.includes('@')) {
    return 'Trade Partner Company';
  }

  const segment = email.split('@')[1]?.split('.')[0] ?? 'Trade Partner';
  return segment
    .replace(/[-_]/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(' ');
}

function mapBackendUser(user: BackendAuthUser, fallback?: Partial<TradeUser>): TradeUser {
  const email = user.email ?? fallback?.email;
  const businessName =
    user.business_name ||
    fallback?.business_name ||
    fallback?.companyName ||
    companyFromEmail(email || undefined);
  const phone = normalizePhone((user.phone as string | undefined) || fallback?.phone || fallback?.whatsapp);
  const whatsapp = normalizePhone((user.whatsapp as string | undefined) || fallback?.whatsapp || fallback?.phone);
  const status = (user.status as TradeUser['status'] | undefined) || fallback?.status || 'pending';

  return {
    id: String(user.id),
    name: user.name || fallback?.name || 'Trade User',
    business_name: businessName,
    phone,
    whatsapp,
    city: (user.city as string | undefined) || fallback?.city || 'N/A',
    status,
    email: email || undefined,
    contactName: user.name || fallback?.contactName || 'Trade User',
    companyName: businessName,
    approvalStatus: status,
  };
}

function mockUserFromIdentifier(identifier: string): TradeUser {
  const isEmail = identifier.includes('@');
  const companyName = isEmail
    ? (identifier.split('@')[1]?.split('.')[0] ?? 'Trade Partner Company').replace(/[-_]/g, ' ')
    : 'Trade Partner Company';

  const normalizedCompany = companyName
    .split(' ')
    .filter(Boolean)
    .map((word) => word[0]?.toUpperCase() + word.slice(1))
    .join(' ');

  const phone = isEmail ? '+10000000000' : normalizePhone(identifier);
  const status = inferStatus(identifier);

  return {
    id: `usr_${identifier.replace(/[^a-z0-9]/gi, '').toLowerCase()}`,
    name: 'Procurement Manager',
    business_name: normalizedCompany || 'Trade Partner Company',
    phone,
    whatsapp: phone,
    city: 'Riyadh',
    status,
    email: isEmail ? identifier : undefined,
    contactName: 'Procurement Manager',
    companyName: normalizedCompany || 'Trade Partner Company',
    approvalStatus: status,
  };
}

function resolveToken(payload: BackendAuthPayload): string {
  const token = payload.token || payload.access_token;
  if (!token) {
    throw new Error('Missing access token in authentication response.');
  }
  return token;
}

function resolveAuthUser(payload: BackendAuthPayload): BackendAuthUser {
  const authUser = payload.user ?? payload.customer;
  if (!authUser) {
    throw new Error('Missing authenticated user payload.');
  }
  return authUser;
}

export async function setToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function deleteToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function login(payload: LoginRequest): Promise<ServiceResult<AuthPayload>> {
  const normalizedEmail = (payload.email ?? '').trim().toLowerCase();

  if (APP_CONFIG.useMockApi) {
    const result = await withDelay<AuthPayload>({
      token: `s3t_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      user: mockUserFromIdentifier(normalizedEmail || 'pending@s3000.trade'),
    });

    return {
      data: result,
      isMock: true,
    };
  }

  if (!normalizedEmail) {
    throw new Error('Email is required.');
  }

  const body = await loginApi({
    email: normalizedEmail,
    password: payload.password,
  });
  const authUser = resolveAuthUser(body);
  const token = resolveToken(body);
  const status = inferStatus(normalizedEmail);

  return {
    data: {
      token,
      user: mapBackendUser(authUser, {
        email: authUser.email || normalizedEmail,
        status,
      }),
    },
    isMock: false,
  };
}

export async function register(payload: RegisterRequest): Promise<ServiceResult<AuthPayload>> {
  if (APP_CONFIG.useMockApi) {
    const result = await withDelay<AuthPayload>({
      token: `s3t_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      user: {
        id: `usr_${payload.phone.replace(/\D/g, '')}`,
        name: payload.name,
        business_name: payload.business_name,
        phone: payload.phone,
        whatsapp: payload.whatsapp,
        city: payload.city,
        status: 'pending',
        email: payload.email,
        contactName: payload.name,
        companyName: payload.business_name,
        approvalStatus: 'pending',
      },
    });

    return {
      data: result,
      isMock: true,
    };
  }

  throw new Error('Registration is disabled in API v2.');
}

export async function fetchCurrentUser(): Promise<ServiceResult<TradeUser>> {
  if (APP_CONFIG.useMockApi) {
    const user = mockUserFromIdentifier('approved@s3000.trade');
    return {
      data: await withDelay(user, 200),
      isMock: true,
    };
  }

  const user = await meApi();

  return {
    data: mapBackendUser(user, {
      status: 'pending',
      email: user.email || undefined,
    }),
    isMock: false,
  };
}

export async function logoutRemote(): Promise<void> {
  if (APP_CONFIG.useMockApi) {
    return;
  }

  try {
    await logoutApi();
  } catch {
    // Local logout should still proceed if remote revoke fails.
  }
}

interface UploadDocumentPayload {
  uri: string;
  mimeType: string;
  fileName: string;
}

export async function uploadVerificationDocument(
  payload: UploadDocumentPayload,
): Promise<ServiceResult<{ uploadId: string }>> {
  const form = new FormData();
  form.append('document', {
    uri: payload.uri,
    type: payload.mimeType,
    name: payload.fileName,
  } as unknown as Blob);

  if (!APP_CONFIG.useMockApi) {
    try {
      const response = await api.post<{ uploadId: string }>(API_ROUTES.auth.documents, form, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return {
        data: response.data,
        isMock: false,
      };
    } catch {
      // Fallback kept only for optional document-upload endpoint.
    }
  }

  return {
    data: await withDelay({
      uploadId: `mock_upload_${Date.now()}`,
    }),
    isMock: true,
  };
}

export async function registerPushToken(pushToken: string): Promise<ServiceResult<{ synced: boolean }>> {
  if (!APP_CONFIG.useMockApi) {
    try {
      const response = await api.post<{ synced: boolean }>(API_ROUTES.auth.pushToken, {
        push_token: pushToken,
      });
      return {
        data: response.data,
        isMock: false,
      };
    } catch {
      throw new Error('Unable to sync push token with the system.');
    }
  }

  return {
    data: await withDelay({ synced: true }),
    isMock: true,
  };
}
