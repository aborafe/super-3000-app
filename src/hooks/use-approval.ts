import { useMemo } from 'react';

import { useAuthStore } from '@/src/store/authStore';
import { canCheckout as canCheckoutGuard, canViewPrices as canViewPricesGuard, getUserStatus, isApproved } from '@/src/utils/guards';

export function useApproval() {
  const user = useAuthStore((state) => state.user);

  return useMemo(
    () => {
      const status = getUserStatus(user);
      return {
        isApproved: isApproved(user),
        canViewPrices: canViewPricesGuard(user),
        canCheckout: canCheckoutGuard(user),
        status,
      };
    },
    [user],
  );
}
