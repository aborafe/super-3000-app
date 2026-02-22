import { AuthPayload, LoginRequest, RegisterRequest, RegisterResult, TradeUser } from '@/src/types/auth';
import {
  deleteToken,
  getToken,
  login as loginCanonical,
  registerPushToken,
  register as registerCanonical,
  setToken,
  uploadVerificationDocument,
} from '@/src/services/auth';

export async function login(request: LoginRequest): Promise<AuthPayload> {
  const result = await loginCanonical(request);
  return result.data;
}

export async function register(request: RegisterRequest): Promise<RegisterResult> {
  const result = await registerCanonical(request);
  return result.data;
}

export { setToken, getToken, deleteToken, uploadVerificationDocument, registerPushToken };

export type LegacyTradeUser = TradeUser;
