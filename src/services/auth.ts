import * as SecureStore from 'expo-secure-store';

import {
  BackendAuthPayload,
  BackendAuthUser,
  login as loginApi,
  logout as logoutApi,
  me as meApi,
  register as registerApi,
  updateMe as updateMeApi,
} from '@/src/api/auth-api';
import { API_ROUTES } from '@/src/api/routes';
import { APP_CONFIG } from '@/src/constants/config';
import { ServiceResult, api } from '@/src/services/api';
import { getAccessToken, setAccessToken } from '@/src/services/api/auth-token';
import { withDelay } from '@/src/services/helpers';
import { AuthPayload, LoginRequest, RegisterRequest, RegisterResult, TradeUser, UpdateProfileRequest } from '@/src/types/auth';

const TOKEN_KEY = 'auth_token';
const supportsPushTokenEndpoint = ['1', 'true'].includes(
  (process.env.EXPO_PUBLIC_ENABLE_PUSH_TOKEN_SYNC ?? '').trim().toLowerCase(),
);
const supportsDocumentUploadEndpoint = ['1', 'true'].includes(
  (process.env.EXPO_PUBLIC_ENABLE_DOCUMENT_UPLOAD ?? '').trim().toLowerCase(),
);
type FlexibleBackendAuthUser = BackendAuthUser & Record<string, unknown>;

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

function readStringField(user: FlexibleBackendAuthUser, keys: string[]): string | undefined {
  for (const key of keys) {
    const value = user[key];
    if (typeof value !== 'string') {
      continue;
    }

    const normalized = value.trim();
    if (normalized.length > 0) {
      return normalized;
    }
  }

  return undefined;
}

function readBooleanField(user: FlexibleBackendAuthUser, keys: string[]): boolean | undefined {
  for (const key of keys) {
    const value = user[key];
    if (typeof value === 'boolean') {
      return value;
    }

    if (typeof value === 'number') {
      if (value === 1) {
        return true;
      }
      if (value === 0) {
        return false;
      }
      continue;
    }

    if (typeof value === 'string') {
      const normalized = value.trim().toLowerCase();
      if (normalized === '1' || normalized === 'true') {
        return true;
      }
      if (normalized === '0' || normalized === 'false') {
        return false;
      }
    }
  }

  return undefined;
}

function readStatusField(user: FlexibleBackendAuthUser, fallback?: TradeUser['status']): TradeUser['status'] {
  const rawStatus = readStringField(user, ['status', 'approval_status', 'account_status'])?.toLowerCase();
  if (rawStatus === 'approved' || rawStatus === 'pending' || rawStatus === 'rejected') {
    return rawStatus;
  }
  if (rawStatus === 'active') {
    return 'approved';
  }
  if (rawStatus === 'inactive') {
    return 'pending';
  }

  const isActive = readBooleanField(user, ['is_active']);
  if (typeof isActive === 'boolean') {
    return isActive ? 'approved' : 'pending';
  }

  return fallback ?? 'pending';
}

function resolvePermissions(
  user: FlexibleBackendAuthUser,
  status: TradeUser['status'],
): TradeUser['permissions'] {
  const permissionsPayload =
    typeof user.permissions === 'object' && user.permissions !== null
      ? (user.permissions as Record<string, unknown>)
      : {};

  const canViewPrices =
    readBooleanField(permissionsPayload as FlexibleBackendAuthUser, ['can_view_prices', 'canViewPrices']) ??
    readBooleanField(user, ['can_view_prices', 'canViewPrices']) ??
    status === 'approved';

  const canCheckout =
    readBooleanField(permissionsPayload as FlexibleBackendAuthUser, ['can_checkout', 'canCheckout']) ??
    readBooleanField(user, ['can_checkout', 'canCheckout']) ??
    status === 'approved';

  return {
    canViewPrices,
    canCheckout,
  };
}

function resolveUserId(user: FlexibleBackendAuthUser, fallbackEmail?: string): string {
  const fromFields = [user.id, user.customer_id, user.user_id]
    .map((value) => {
      if (typeof value === 'number') {
        return String(value);
      }
      if (typeof value === 'string' && value.trim().length > 0) {
        return value.trim();
      }
      return null;
    })
    .find((value): value is string => Boolean(value));

  if (fromFields) {
    return fromFields;
  }

  const emailSeed = (fallbackEmail ?? '').replace(/[^a-z0-9]/gi, '').toLowerCase();
  return emailSeed ? `usr_${emailSeed}` : `usr_${Date.now()}`;
}

function mapBackendUser(user: BackendAuthUser, fallback?: Partial<TradeUser>): TradeUser {
  const source = user as FlexibleBackendAuthUser;
  const email =
    readStringField(source, ['email', 'user_email']) ??
    fallback?.email;
  const businessName =
    readStringField(source, ['business_name', 'company_name', 'company', 'businessName', 'trade_name']) ||
    fallback?.business_name ||
    fallback?.companyName ||
    companyFromEmail(email || undefined);
  const phone = normalizePhone(
    readStringField(source, ['phone', 'mobile', 'phone_number']) || fallback?.phone || fallback?.whatsapp,
  );
  const whatsapp = normalizePhone(
    readStringField(source, ['whatsapp', 'whatsapp_number', 'whats_app']) || fallback?.whatsapp || fallback?.phone,
  );
  const status = readStatusField(source, fallback?.status);
  const address = readStringField(source, ['address', 'street_address']) || fallback?.address || '';
  const name =
    readStringField(source, ['name', 'full_name', 'customer_name', 'display_name']) ||
    fallback?.name ||
    'Trade User';
  const city = readStringField(source, ['city', 'address_city']) || fallback?.city || 'N/A';
  const permissions = resolvePermissions(source, status);

  return {
    id: resolveUserId(source, email || undefined),
    name,
    business_name: businessName,
    phone,
    whatsapp,
    city,
    address,
    status,
    email: email || undefined,
    permissions,
    contactName: name || fallback?.contactName || 'Trade User',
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
    address: 'Default warehouse address',
    status,
    permissions: {
      canViewPrices: status === 'approved',
      canCheckout: status === 'approved',
    },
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

function resolveAuthUser(payload: BackendAuthPayload): BackendAuthUser | null {
  return payload.user ?? payload.customer ?? null;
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
  const token = resolveToken(body);
  const previousToken = getAccessToken();
  let profileFromMe: BackendAuthUser;

  setAccessToken(token);
  try {
    profileFromMe = await meApi();
  } catch {
    throw new Error('Login token verification failed on /me.');
  } finally {
    setAccessToken(previousToken);
  }

  const authUser = resolveAuthUser(body) ?? profileFromMe;

  return {
    data: {
      token,
      user: mapBackendUser(authUser, {
        email: authUser.email || normalizedEmail,
        status: 'pending',
      }),
    },
    isMock: false,
  };
}

export async function register(payload: RegisterRequest): Promise<ServiceResult<RegisterResult>> {
  const normalizedEmail = payload.email.trim().toLowerCase();
  const derivedBusinessName = companyFromEmail(normalizedEmail);

  if (APP_CONFIG.useMockApi) {
    const result = await withDelay<RegisterResult>({
      user: {
        id: `usr_${payload.phone.replace(/\D/g, '')}`,
        name: payload.name,
        business_name: derivedBusinessName,
        phone: payload.phone,
        whatsapp: payload.whatsapp ?? payload.phone,
        city: payload.city,
        address: payload.address,
        status: 'pending',
        permissions: {
          canViewPrices: false,
          canCheckout: false,
        },
        email: normalizedEmail,
        contactName: payload.name,
        companyName: derivedBusinessName,
        approvalStatus: 'pending',
      },
      pendingActivation: true,
      message: 'تم إنشاء الحساب. بانتظار تفعيل المسؤول.',
    });

    return {
      data: result,
      isMock: true,
    };
  }

  const body = await registerApi({
    ...payload,
    email: normalizedEmail,
    name: payload.name.trim(),
    phone: payload.phone.trim(),
    whatsapp: payload.whatsapp?.trim(),
    city: payload.city.trim(),
    address: payload.address.trim(),
  });

  const user = mapBackendUser(body.customer, {
    name: payload.name.trim(),
    email: normalizedEmail,
    phone: payload.phone.trim(),
    whatsapp: payload.whatsapp?.trim() || payload.phone.trim(),
    city: payload.city.trim(),
    address: payload.address.trim(),
    status: 'pending',
    business_name: derivedBusinessName,
    companyName: derivedBusinessName,
  });

  return {
    data: {
      user,
      pendingActivation: true,
      message: 'تم إنشاء الحساب. بانتظار تفعيل المسؤول.',
    },
    isMock: false,
  };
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

export async function updateCurrentUserProfile(payload: UpdateProfileRequest): Promise<ServiceResult<TradeUser>> {
  const normalizedEmail = payload.email.trim().toLowerCase();

  if (APP_CONFIG.useMockApi) {
    return {
      data: await withDelay({
        id: `usr_${normalizedEmail.replace(/[^a-z0-9]/gi, '').toLowerCase()}`,
        name: payload.name.trim(),
        business_name: companyFromEmail(normalizedEmail),
        phone: normalizePhone(payload.phone.trim()),
        whatsapp: normalizePhone((payload.whatsapp ?? payload.phone).trim()),
        city: payload.city.trim(),
        address: payload.address.trim(),
        status: 'approved',
        permissions: {
          canViewPrices: true,
          canCheckout: true,
        },
        email: normalizedEmail,
        contactName: payload.name.trim(),
        companyName: companyFromEmail(normalizedEmail),
        approvalStatus: 'approved',
      } satisfies TradeUser),
      isMock: true,
    };
  }

  const user = await updateMeApi({
    name: payload.name.trim(),
    email: normalizedEmail,
    phone: payload.phone.trim(),
    whatsapp: payload.whatsapp?.trim() || payload.phone.trim(),
    city: payload.city.trim(),
    address: payload.address.trim(),
  });

  return {
    data: mapBackendUser(user, {
      name: payload.name.trim(),
      email: normalizedEmail,
      phone: payload.phone.trim(),
      whatsapp: payload.whatsapp?.trim() || payload.phone.trim(),
      city: payload.city.trim(),
      address: payload.address.trim(),
      status: 'pending',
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
  if (!supportsDocumentUploadEndpoint) {
    return {
      data: await withDelay({
        uploadId: `local_upload_${Date.now()}`,
      }),
      isMock: true,
    };
  }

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
  if (!supportsPushTokenEndpoint) {
    return {
      data: await withDelay({ synced: false }, 120),
      isMock: true,
    };
  }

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

