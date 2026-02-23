import { AxiosRequestConfig } from 'axios';

import {
  listCategories,
  listProducts,
  getProduct,
  BackendCategory,
  BackendProduct,
} from '@/src/api';
import type { ProductFilter, ProductSort } from '@/src/api';
import { APP_CONFIG } from '@/src/constants/config';
import { ServiceResult } from '@/src/services/api';
import { withDelay } from '@/src/services/helpers';
import { mockCategories, mockProducts } from '@/src/services/mock-data';
import { Product, ProductCategory, TierPrice } from '@/src/types/product';

interface ProductsQuery {
  categoryId?: string;
  query?: string;
  filter?: ProductFilter;
  sort?: ProductSort;
  page?: number;
  pageSize?: number;
  signal?: AbortSignal;
}

export interface PaginatedProducts {
  items: Product[];
  page: number;
  pageSize: number;
  total: number;
  hasNextPage: boolean;
  currentPage: number;
  lastPage: number;
}

function compareByNewest(a: Product, b: Product): number {
  const aId = Number(a.id);
  const bId = Number(b.id);

  if (Number.isFinite(aId) && Number.isFinite(bId)) {
    return bId - aId;
  }

  return 0;
}

function compareByBestSelling(a: Product, b: Product): number {
  const bestSellerDelta = Number(b.bestSeller) - Number(a.bestSeller);
  if (bestSellerDelta !== 0) {
    return bestSellerDelta;
  }

  return compareByNewest(a, b);
}

function resolveSort(params: ProductsQuery): ProductSort {
  if (params.sort) {
    return params.sort;
  }

  switch (params.filter ?? 'all') {
    case 'popular':
    case 'best':
      return 'best_selling';
    case 'price':
      return 'price_asc';
    case 'new':
    case 'all':
    default:
      return 'newest';
  }
}

function sortProducts(products: Product[], params: ProductsQuery): Product[] {
  const sort = resolveSort(params);

  if (sort === 'best_selling') {
    return [...products].sort(compareByBestSelling);
  }

  if (sort === 'price_asc') {
    return [...products].sort((a, b) => a.basePrice - b.basePrice || compareByNewest(a, b));
  }

  if (sort === 'price_desc') {
    return [...products].sort((a, b) => b.basePrice - a.basePrice || compareByNewest(a, b));
  }

  return [...products].sort(compareByNewest);
}

function filterProducts(products: Product[], params: ProductsQuery): Product[] {
  const query = params.query?.trim().toLowerCase() ?? '';

  const filtered = products.filter((product) => {
    const matchesCategory = params.categoryId ? product.categoryId === params.categoryId : true;
    const matchesQuery =
      query.length === 0 ||
      product.sku.toLowerCase().includes(query) ||
      product.name.toLowerCase().includes(query) ||
      product.brand.toLowerCase().includes(query);

    return matchesCategory && matchesQuery;
  });

  const postFilter = (params.filter ?? 'all') === 'popular' ? filtered.filter((product) => product.bestSeller) : filtered;

  return sortProducts(postFilter, params);
}

function paginateProducts(items: Product[], page: number, pageSize: number): PaginatedProducts {
  const start = (page - 1) * pageSize;
  const pagedItems = items.slice(start, start + pageSize);
  const lastPage = Math.max(1, Math.ceil(items.length / pageSize));

  return {
    items: pagedItems,
    page,
    pageSize,
    total: items.length,
    hasNextPage: page < lastPage,
    currentPage: page,
    lastPage,
  };
}

function mapCategory(category: BackendCategory): ProductCategory {
  const rawImage = typeof category.cover_image_url === 'string' ? category.cover_image_url.trim() : '';
  const fallbackImage = typeof category.image_url === 'string' ? category.image_url.trim() : '';
  const candidate = rawImage || fallbackImage;
  let coverImageUrl: string | undefined;

  if (candidate) {
    if (/^(https?:|data:|file:|content:)/i.test(candidate)) {
      coverImageUrl = candidate;
    } else {
      try {
        const origin = new URL(APP_CONFIG.apiBaseUrl).origin;
        coverImageUrl = candidate.startsWith('/')
          ? `${origin}${candidate}`
          : `${origin}/${candidate.replace(/^\/+/, '')}`;
      } catch {
        coverImageUrl = candidate;
      }
    }
  }

  return {
    id: String(category.id),
    name: category.name,
    icon: category.icon || 'shape-outline',
    accentColor: category.accentColor || '#1E5BB8',
    coverImageUrl,
  };
}

function placeholderImage(sku: string): string {
  return `https://placehold.co/600x400/png?text=${encodeURIComponent(sku)}`;
}

function normalizeImageValue(value: unknown): string | null {
  if (typeof value === 'string') {
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
  }

  if (!value || typeof value !== 'object') {
    return null;
  }

  const record = value as Record<string, unknown>;
  const candidates = [
    record.url,
    record.image,
    record.image_url,
    record.cover_image_url,
    record.path,
    record.src,
  ];

  for (const candidate of candidates) {
    const parsed = normalizeImageValue(candidate);
    if (parsed) {
      return parsed;
    }
  }

  return null;
}

function uniqueImages(items: (string | null | undefined)[]): string[] {
  const seen = new Set<string>();
  const output: string[] = [];

  for (const item of items) {
    const normalized = normalizeImageValue(item);
    if (!normalized || seen.has(normalized)) {
      continue;
    }

    seen.add(normalized);
    output.push(normalized);
  }

  return output;
}

function parseImagesField(images: unknown): string[] {
  if (!images) {
    return [];
  }

  if (Array.isArray(images)) {
    return uniqueImages(images.map((item) => normalizeImageValue(item)));
  }

  if (typeof images === 'string') {
    const value = images.trim();
    if (!value) {
      return [];
    }

    if (value.startsWith('[') || value.startsWith('{')) {
      try {
        return parseImagesField(JSON.parse(value));
      } catch {
        // Fall through to direct URL parsing.
      }
    }

    const single = normalizeImageValue(value);
    return single ? [single] : [];
  }

  if (typeof images === 'object') {
    const payload = images as Record<string, unknown>;
    if (Array.isArray(payload.data)) {
      return parseImagesField(payload.data);
    }

    const single = normalizeImageValue(payload);
    return single ? [single] : [];
  }

  return [];
}

function parseTierPricing(raw: BackendProduct['tier_pricing'], fallbackPrice: number): TierPrice[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [{ minQty: 1, unitPrice: fallbackPrice }];
  }

  const normalized = raw
    .map((entry) => {
      const minQtyRaw = entry?.min_qty ?? entry?.minQty ?? 1;
      const unitPriceRaw = entry?.unit_price ?? entry?.unitPrice ?? entry?.price ?? fallbackPrice;

      const minQty = Math.max(1, Number(minQtyRaw) || 1);
      const unitPrice = Number(unitPriceRaw);

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        return null;
      }

      return {
        minQty,
        unitPrice,
      };
    })
    .filter((tier): tier is TierPrice => Boolean(tier))
    .sort((a, b) => a.minQty - b.minQty);

  if (normalized.length === 0) {
    return [{ minQty: 1, unitPrice: fallbackPrice }];
  }

  if (normalized[0].minQty > 1) {
    normalized.unshift({
      minQty: 1,
      unitPrice: normalized[0].unitPrice,
    });
  }

  return normalized;
}

function mapProduct(product: BackendProduct): Product {
  const fallbackPrice = Number(product.price || 0);
  const tierPricing = parseTierPricing(product.tier_pricing, fallbackPrice);
  const basePrice = tierPricing[0]?.unitPrice ?? fallbackPrice;
  const categoryId = product.category_id ?? product.category?.id ?? 'uncategorized';
  const coverImageUrl = normalizeImageValue(product.cover_image_url) || normalizeImageValue(product.image_url) || placeholderImage(product.sku);
  const images = uniqueImages([
    coverImageUrl,
    ...parseImagesField(product.images),
    normalizeImageValue(product.image_url),
  ]);

  return {
    id: String(product.id),
    name: product.name,
    brand: product.brand || 'Generic',
    sku: product.sku,
    description: product.description || '',
    categoryId: String(categoryId),
    coverImageUrl,
    images,
    imageUrl: coverImageUrl,
    unitLabel: product.unit_label || 'Unit',
    stock: Number(product.stock_qty || 0),
    featured: Boolean(product.featured),
    bestSeller: Boolean(product.best_seller),
    basePrice,
    tierPricing,
  };
}

export async function getCategories(): Promise<ServiceResult<ProductCategory[]>> {
  if (APP_CONFIG.useMockApi) {
    return {
      data: await withDelay(mockCategories),
      isMock: true,
    };
  }

  const response = await listCategories();
  const categories = response.items.map(mapCategory);

  return {
    data: categories,
    isMock: false,
  };
}

export async function getProductsByCategory(params: ProductsQuery): Promise<ServiceResult<PaginatedProducts>> {
  const page = Math.max(params.page ?? 1, 1);
  const pageSize = Math.max(params.pageSize ?? 20, 1);

  if (APP_CONFIG.useMockApi) {
    const filtered = filterProducts(mockProducts, params);
    const paginated = paginateProducts(filtered, page, pageSize);

    return {
      data: await withDelay(paginated),
      isMock: true,
    };
  }

  const config: AxiosRequestConfig = {};
  if (params.signal) {
    config.signal = params.signal;
  }

  const response = await listProducts(
    {
      category_id: params.categoryId,
      q: params.query,
      filter: params.filter,
      sort: params.sort,
      page,
      per_page: pageSize,
    },
    config,
  );

  const items = response.items.map(mapProduct);
  const pagination = response.meta?.pagination;
  const currentPage = pagination?.current_page ?? page;
  const lastPage = pagination?.last_page ?? Math.max(1, Math.ceil((pagination?.total ?? items.length) / pageSize));
  const total = pagination?.total ?? items.length;
  const hasNextPage = currentPage < lastPage;

  return {
    data: {
      items,
      page: currentPage,
      pageSize: pagination?.per_page ?? pageSize,
      total,
      hasNextPage,
      currentPage,
      lastPage,
    },
    isMock: false,
  };
}

export async function getProductById(productId: string, signal?: AbortSignal): Promise<ServiceResult<Product | null>> {
  if (APP_CONFIG.useMockApi) {
    const product = mockProducts.find((item) => item.id === productId) ?? null;
    return {
      data: await withDelay(product),
      isMock: true,
    };
  }

  const response = await getProduct(productId, signal ? { signal } : undefined);

  return {
    data: response ? mapProduct(response) : null,
    isMock: false,
  };
}
