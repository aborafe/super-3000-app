import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, ListRenderItemInfo, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppScreen } from '@/src/components/layout/app-screen';
import { ProductCard } from '@/src/components/product/product-card';
import { ProductCardSkeleton } from '@/src/components/product/product-card-skeleton';
import { EmptyState } from '@/src/components/ui/empty-state';
import { ScreenTitle } from '@/src/components/ui/screen-title';
import { SearchInput } from '@/src/components/ui/search-input';
import { APP_CONFIG } from '@/src/constants/config';
import { theme } from '@/src/constants/theme';
import { useApproval } from '@/src/hooks/use-approval';
import { useDebouncedValue } from '@/src/hooks/use-debounced-value';
import { useRealtimeRefresh } from '@/src/hooks/use-realtime-refresh';
import { useTranslation } from '@/src/i18n/use-translation';
import { getCategories, getProductsByCategory } from '@/src/services/catalog';
import { useAuthStore } from '@/src/store/authStore';
import { useCartStore } from '@/src/store/cartStore';
import { useToastStore } from '@/src/store/toastStore';
import { Product } from '@/src/types/product';

const PAGE_SIZE = 20;

export default function CategoryProductsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const addItem = useCartStore((state) => state.addItem);
  const showToast = useToastStore((state) => state.showToast);
  const { canViewPrices } = useApproval();
  const { isArabic, t } = useTranslation();
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query, 500);
  const [products, setProducts] = useState<Product[]>([]);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isPaging, setIsPaging] = useState(false);
  const [categoryName, setCategoryName] = useState(t('common.category'));
  const requestKeyRef = useRef<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)');
  }, []);

  const loadPage = useCallback(
    async (targetPage: number, options?: { refresh?: boolean; append?: boolean }) => {
      if (!id || !token || !isHydrated) {
        return;
      }

      const requestKey = `${id}|${debouncedQuery}|${targetPage}`;
      if (requestKeyRef.current === requestKey) {
        return;
      }
      requestKeyRef.current = requestKey;

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      if (targetPage === 1) {
        setIsLoading(!options?.refresh);
        setIsRefreshing(Boolean(options?.refresh));
      } else {
        setIsPaging(true);
      }

      try {
        const response = await getProductsByCategory({
          categoryId: id,
          query: debouncedQuery,
          page: targetPage,
          pageSize: PAGE_SIZE,
          signal: controller.signal,
        });

        setHasNextPage(response.data.hasNextPage);
        setPage(targetPage);
        setProducts((current) => (options?.append ? [...current, ...response.data.items] : response.data.items));
      } catch {
        // Keep previous data and rely on existing empty state when appropriate.
      } finally {
        if (requestKeyRef.current === requestKey) {
          requestKeyRef.current = null;
        }
        setIsLoading(false);
        setIsRefreshing(false);
        setIsPaging(false);
      }
    },
    [debouncedQuery, id, isHydrated, token],
  );

  useEffect(() => {
    let active = true;
    async function loadCategoryName() {
      if (!token || !isHydrated) {
        setCategoryName(t('common.category'));
        return;
      }

      try {
        const categories = await getCategories();
        if (!active) {
          return;
        }
        const category = categories.data.find((item) => item.id === id);
        setCategoryName(category?.name ?? t('common.category'));
      } catch {
        if (active) {
          setCategoryName(t('common.category'));
        }
      }
    }
    loadCategoryName();
    return () => {
      active = false;
    };
  }, [id, isHydrated, t, token]);

  useEffect(() => {
    loadPage(1);
  }, [debouncedQuery, id, loadPage]);

  useRealtimeRefresh(() => loadPage(1), {
    enabled: Boolean(id && isHydrated && token),
    intervalMs: APP_CONFIG.liveSyncIntervalMs,
  });

  useEffect(
    () => () => {
      abortControllerRef.current?.abort();
    },
    [],
  );

  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<Product>) => (
      <View style={styles.productCell}>
        <ProductCard
          product={item}
          canViewPrice={canViewPrices}
          onPress={() =>
            router.push({
              pathname: '/product/[id]',
              params: { id: item.id },
            })
          }
          onQuickAdd={() => {
            addItem({ product: item, quantity: 1 });
            showToast({
              tone: 'success',
              title: t('cart.addedTitle'),
              message: t('cart.addedMessage', { name: item.name }),
            });
          }}
        />
      </View>
    ),
    [addItem, canViewPrices, showToast, t],
  );

  const skeletonItems = useMemo(
    () =>
      Array.from({ length: 4 }).map((_, index) => (
        <View key={`category-skeleton-${index}`} style={styles.productCell}>
          <ProductCardSkeleton />
        </View>
      )),
    [],
  );

  const onEndReached = useCallback(() => {
    if (isLoading || isPaging || !hasNextPage) {
      return;
    }
    loadPage(page + 1, { append: true });
  }, [hasNextPage, isLoading, isPaging, loadPage, page]);

  return (
    <AppScreen style={styles.screen}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={styles.row}
        renderItem={renderItem}
        contentContainerStyle={styles.content}
        ListHeaderComponent={
          <View>
            <Pressable onPress={handleBack} style={styles.backButton}>
              <Text style={styles.backLabel}>{isArabic ? `→ ${t('categoryProducts.back')}` : `← ${t('categoryProducts.back')}`}</Text>
            </Pressable>
            <ScreenTitle title={categoryName} subtitle={t('categoryProducts.subtitle')} />
            <SearchInput value={query} onChangeText={setQuery} placeholder={t('categoryProducts.searchPlaceholder')} />
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.skeletonGrid}>{skeletonItems}</View>
          ) : (
            <EmptyState
              icon="archive-search-outline"
              title={t('categoryProducts.emptyTitle')}
              message={t('categoryProducts.emptyMessage')}
            />
          )
        }
        ListFooterComponent={isPaging ? <View style={styles.skeletonGrid}>{skeletonItems}</View> : <View style={styles.footerSpace} />}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={() => loadPage(1, { refresh: true })} />}
        showsVerticalScrollIndicator={false}
        onEndReachedThreshold={0.35}
        onEndReached={onEndReached}
        initialNumToRender={6}
        windowSize={10}
        removeClippedSubviews
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
  },
  content: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xl + 112,
    flexGrow: 1,
  },
  row: {
    justifyContent: 'space-between',
  },
  productCell: {
    width: '48%',
    marginBottom: theme.spacing.md,
  },
  backButton: {
    marginBottom: theme.spacing.sm,
  },
  backLabel: {
    fontFamily: theme.typography.body,
    fontSize: theme.typography.bodyMd,
    color: theme.colors.primaryLight,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: theme.spacing.md,
  },
  footerSpace: {
    height: theme.spacing.xl + 48,
  },
});
