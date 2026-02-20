import { AccountStatus, TradeUser } from '@/src/types/auth';

export function getUserStatus(user: TradeUser | null | undefined): AccountStatus {
  if (!user) {
    return 'pending';
  }

  return user.status ?? user.approvalStatus ?? 'pending';
}

export function isApproved(user: TradeUser | null | undefined): boolean {
  return getUserStatus(user) === 'approved';
}

export function canViewPrices(user: TradeUser | null | undefined): boolean {
  return isApproved(user);
}

export function canCheckout(user: TradeUser | null | undefined): boolean {
  return isApproved(user);
}
