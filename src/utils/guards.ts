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

function readPermission(
  user: TradeUser | null | undefined,
  permission: keyof NonNullable<TradeUser['permissions']>,
): boolean | null {
  if (!user?.permissions) {
    return null;
  }

  const value = user.permissions[permission];
  return typeof value === 'boolean' ? value : null;
}

export function canViewPrices(user: TradeUser | null | undefined): boolean {
  return readPermission(user, 'canViewPrices') ?? isApproved(user);
}

export function canCheckout(user: TradeUser | null | undefined): boolean {
  return readPermission(user, 'canCheckout') ?? isApproved(user);
}
