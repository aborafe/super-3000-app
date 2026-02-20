import { TierPrice } from '@/src/types/product';

export function getTierPriceForQuantity(tiers: TierPrice[], quantity: number): number {
  const sorted = [...tiers].sort((a, b) => a.minQty - b.minQty);
  let match = sorted[0];

  for (const tier of sorted) {
    if (quantity >= tier.minQty) {
      match = tier;
    } else {
      break;
    }
  }

  return match.unitPrice;
}
