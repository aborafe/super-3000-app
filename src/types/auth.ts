export type AccountStatus = 'approved' | 'pending' | 'rejected';

export interface TradeUserPermissions {
  canViewPrices: boolean;
  canCheckout: boolean;
}

export interface TradeUser {
  id: string;
  name: string;
  business_name: string;
  phone: string;
  whatsapp: string;
  city: string;
  address?: string;
  status: AccountStatus;
  email?: string;
  permissions?: TradeUserPermissions;
  // Legacy compatibility fields kept during migration.
  contactName?: string;
  companyName?: string;
  approvalStatus?: AccountStatus;
}

export interface AuthPayload {
  token: string;
  user: TradeUser;
}

export interface RegisterResult {
  user: TradeUser;
  pendingActivation: boolean;
  message: string;
}

export interface LoginRequest {
  email?: string;
  device_name?: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  city: string;
  address: string;
  password: string;
  password_confirmation: string;
}

export interface UpdateProfileRequest {
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  city: string;
  address: string;
}
