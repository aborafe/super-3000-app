import { getCategories, getProductById, getProductsByCategory } from '@/src/services/catalog';
import { Product, ProductCategory } from '@/src/types/product';

interface ProductQuery {
  sku?: string;
  categoryId?: string;
}

export async function fetchCategories(): Promise<ProductCategory[]> {
  const result = await getCategories();
  return result.data;
}

export async function fetchProducts(query?: ProductQuery): Promise<Product[]> {
  const result = await getProductsByCategory({
    categoryId: query?.categoryId,
    query: query?.sku,
    page: 1,
    pageSize: 500,
  });
  return result.data.items;
}

export async function fetchFeaturedProducts(): Promise<Product[]> {
  const products = await fetchProducts();
  return products.filter((product) => product.featured);
}

export async function fetchBestSellers(): Promise<Product[]> {
  const products = await fetchProducts();
  return products.filter((product) => product.bestSeller);
}

export async function fetchProductById(productId: string): Promise<Product | null> {
  const result = await getProductById(productId);
  return result.data;
}
