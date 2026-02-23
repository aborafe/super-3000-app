import { create } from 'zustand';

import type { ProductFilter } from '@/src/api/product.api';
import { getCategories, getProductById as getProductByIdService, getProductsByCategory } from '@/src/services/catalog';
import { fetchBestSellers, fetchFeaturedProducts } from '@/src/services/product.service';
import { Product, ProductCategory } from '@/src/types/product';
import { normalizeApiError } from '@/src/utils/api-error';

const PRODUCTS_PAGE_SIZE = 20;
const inFlightProductKeys = new Set<string>();

interface ProductsMetaState {
  currentPage: number;
  lastPage: number;
  total: number;
  perPage: number;
}

interface LoadProductsOptions {
  refresh?: boolean;
  append?: boolean;
  query?: string;
  categoryId?: string | null;
  filter?: ProductFilter;
  silent?: boolean;
}

interface LoadHomeDataOptions {
  refresh?: boolean;
  silent?: boolean;
}

interface ProductState {
  categories: ProductCategory[];
  products: Product[];
  featuredProducts: Product[];
  bestSellers: Product[];
  isMockData: boolean;
  isHomeLoading: boolean;
  isProductsLoading: boolean;
  isPagingProducts: boolean;
  isRefreshingHome: boolean;
  isRefreshingProducts: boolean;
  hasNextProducts: boolean;
  productsPage: number;
  productQuery: string;
  productCategoryId: string | null;
  productFilter: ProductFilter;
  productsMeta: ProductsMetaState | null;
  errorMessage: string | null;
  loadHomeData: (options?: boolean | LoadHomeDataOptions) => Promise<void>;
  loadProducts: (options?: boolean | LoadProductsOptions) => Promise<void>;
  loadMoreProducts: () => Promise<void>;
  setProductsFilters: (filters: { query?: string; categoryId?: string | null; filter?: ProductFilter }) => Promise<void>;
  getProductById: (productId: string, signal?: AbortSignal, forceRefresh?: boolean) => Promise<Product | null>;
  clearError: () => void;
}

function normalizeQuery(value: string | undefined): string {
  return value?.trim() ?? '';
}

function normalizeProductFilter(value: ProductFilter | undefined): ProductFilter {
  return value ?? 'all';
}

function buildProductsRequestKey(params: {
  categoryId: string | null;
  query: string;
  filter: ProductFilter;
  page: number;
  pageSize: number;
}): string {
  return `${params.categoryId ?? 'all'}|${params.query}|${params.filter}|${params.page}|${params.pageSize}`;
}

function mergeUniqueProducts(existing: Product[], incoming: Product[]): Product[] {
  const map = new Map<string, Product>();
  existing.forEach((item) => map.set(item.id, item));
  incoming.forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
}

function upsertSingleProduct(items: Product[], incoming: Product): Product[] {
  let found = false;
  const next = items.map((item) => {
    if (item.id !== incoming.id) {
      return item;
    }
    found = true;
    return incoming;
  });

  return found ? next : items;
}

export const useProductStore = create<ProductState>()((set, get) => ({
  categories: [],
  products: [],
  featuredProducts: [],
  bestSellers: [],
  isMockData: false,
  isHomeLoading: false,
  isProductsLoading: false,
  isPagingProducts: false,
  isRefreshingHome: false,
  isRefreshingProducts: false,
  hasNextProducts: false,
  productsPage: 1,
  productQuery: '',
  productCategoryId: null,
  productFilter: 'all',
  productsMeta: null,
  errorMessage: null,
  async loadHomeData(options = false) {
    const parsedOptions = typeof options === 'boolean' ? { refresh: options } : options;
    const isRefresh = Boolean(parsedOptions?.refresh);
    const silent = Boolean(parsedOptions?.silent);

    if (!silent) {
      set({
        isHomeLoading: !isRefresh,
        isRefreshingHome: isRefresh,
        errorMessage: null,
      });
    }

    try {
      const [categoriesResponse, featuredProducts, bestSellers] = await Promise.all([
        getCategories(),
        fetchFeaturedProducts(),
        fetchBestSellers(),
      ]);

      set({
        categories: categoriesResponse.data,
        featuredProducts,
        bestSellers,
        isMockData: categoriesResponse.isMock,
        isHomeLoading: silent ? get().isHomeLoading : false,
        isRefreshingHome: silent ? get().isRefreshingHome : false,
      });
    } catch (error) {
      const normalized = normalizeApiError(error, 'Unable to load catalog highlights.');
      if (!silent) {
        set({
          isHomeLoading: false,
          isRefreshingHome: false,
          errorMessage: normalized.message,
        });
      }
    }
  },
  async loadProducts(options = false) {
    const parsedOptions = typeof options === 'boolean' ? { refresh: options } : options;
    const refresh = Boolean(parsedOptions.refresh);
    const append = Boolean(parsedOptions.append);
    const silent = Boolean(parsedOptions.silent);

    const current = get();
    const query = normalizeQuery(parsedOptions.query ?? current.productQuery);
    const categoryId = parsedOptions.categoryId ?? current.productCategoryId;
    const filter = normalizeProductFilter(parsedOptions.filter ?? current.productFilter);

    const page = append ? current.productsPage + 1 : 1;

    if (append && (!current.hasNextProducts || current.isPagingProducts)) {
      return;
    }

    if (!append && current.isProductsLoading && !refresh) {
      return;
    }

    const requestKey = buildProductsRequestKey({
      categoryId,
      query,
      filter,
      page,
      pageSize: PRODUCTS_PAGE_SIZE,
    });

    if (inFlightProductKeys.has(requestKey)) {
      return;
    }
    inFlightProductKeys.add(requestKey);

    if (!silent) {
      if (append) {
        set({
          isPagingProducts: true,
          errorMessage: null,
        });
      } else {
        set({
          isProductsLoading: !refresh,
          isRefreshingProducts: refresh,
          errorMessage: null,
        });
      }
    }

    try {
      const response = await getProductsByCategory({
        categoryId: categoryId ?? undefined,
        query: query || undefined,
        filter,
        page,
        pageSize: PRODUCTS_PAGE_SIZE,
      });

      const nextProducts = append ? mergeUniqueProducts(get().products, response.data.items) : response.data.items;

      set({
        products: nextProducts,
        isMockData: response.isMock,
        isProductsLoading: silent ? get().isProductsLoading : false,
        isRefreshingProducts: silent ? get().isRefreshingProducts : false,
        isPagingProducts: silent ? get().isPagingProducts : false,
        hasNextProducts: response.data.hasNextPage,
        productsPage: response.data.currentPage,
        productQuery: query,
        productCategoryId: categoryId ?? null,
        productFilter: filter,
        productsMeta: {
          currentPage: response.data.currentPage,
          lastPage: response.data.lastPage,
          total: response.data.total,
          perPage: response.data.pageSize,
        },
      });
    } catch (error) {
      const normalized = normalizeApiError(error, 'Unable to load product inventory.');
      if (!silent) {
        set({
          isProductsLoading: false,
          isRefreshingProducts: false,
          isPagingProducts: false,
          errorMessage: normalized.message,
        });
      }
    } finally {
      inFlightProductKeys.delete(requestKey);
    }
  },
  async loadMoreProducts() {
    await get().loadProducts({ append: true });
  },
  async setProductsFilters(filters) {
    const query = normalizeQuery(filters.query);
    const categoryId = filters.categoryId ?? null;
    const filter = normalizeProductFilter(filters.filter ?? get().productFilter);

    set({
      productQuery: query,
      productCategoryId: categoryId,
      productFilter: filter,
    });

    await get().loadProducts({
      query,
      categoryId,
      filter,
    });
  },
  async getProductById(productId, signal, forceRefresh = false) {
    const state = get();
    const cachedProduct =
      state.products.find((item) => item.id === productId) ||
      state.featuredProducts.find((item) => item.id === productId) ||
      state.bestSellers.find((item) => item.id === productId);

    if (cachedProduct && !forceRefresh) {
      return cachedProduct;
    }

    try {
      const response = await getProductByIdService(productId, signal);
      if (response.data) {
        set((current) => ({
          products: upsertSingleProduct(current.products, response.data!),
          featuredProducts: upsertSingleProduct(current.featuredProducts, response.data!),
          bestSellers: upsertSingleProduct(current.bestSellers, response.data!),
        }));
        return response.data;
      }
    } catch {
      if (cachedProduct) {
        return cachedProduct;
      }
      return null;
    }

    return cachedProduct ?? null;
  },
  clearError() {
    set({ errorMessage: null });
  },
}));
