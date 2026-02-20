export interface TierPrice {
  minQty: number;
  unitPrice: number;
}

export interface ProductCategory {
  id: string;
  name: string;
  icon: string;
  accentColor: string;
  coverImageUrl?: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  sku: string;
  description: string;
  categoryId: string;
  coverImageUrl?: string;
  images?: string[];
  imageUrl: string;
  unitLabel: string;
  stock: number;
  featured: boolean;
  bestSeller: boolean;
  basePrice: number;
  tierPricing: TierPrice[];
}
