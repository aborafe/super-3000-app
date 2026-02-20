import { Product, TierPrice } from '@/src/types/product';

export interface CartLineItem {
  productId: string;
  name: string;
  sku: string;
  imageUrl: string;
  quantity: number;
  unitLabel: string;
  selectedPrice: number;
  tierPricing: TierPrice[];
}

export interface CartSummary {
  subtotal: number;
  totalItems: number;
}

export interface AddToCartPayload {
  product: Product;
  quantity?: number;
}
