export type AccountStatus = 'approved' | 'pending' | 'rejected';

export interface TradeUser {
  id: string;
  name: string;
  business_name: string;
  phone: string;
  whatsapp: string;
  city: string;
  status: AccountStatus;
  email?: string;
  // Legacy compatibility fields kept during migration.
  contactName?: string;
  companyName?: string;
  approvalStatus?: AccountStatus;
}

export interface AuthPayload {
  token: string;
  user: TradeUser;
}

export interface LoginRequest {
  email?: string;
  device_name?: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  business_name: string;
  phone: string;
  whatsapp: string;
  city: string;
  password: string;
}
