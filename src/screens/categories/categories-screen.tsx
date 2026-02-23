import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';

import type { ProductFilter } from '@/src/api/product.api';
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
import { useAuthStore } from '@/src/store/authStore';
import { useCartStore } from '@/src/store/cartStore';
import { useProductStore } from '@/src/store/product.store';
import { useToastStore } from '@/src/store/toastStore';
import { Product } from '@/src/types/product';

type SearchFilter = ProductFilter;

function parsePresetFilter(value: string | string[] | undefined): SearchFilter | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!candidate) {
    return null;
  }

  if (candidate === 'all' || candidate === 'popular' || candidate === 'best' || candidate === 'new' || candidate === 'price') {
    return candidate;
  }

  return null;
}

export default function CategoriesScreen() {
  const params = useLocalSearchParams<{ presetFilter?: string | string[] }>();
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const addItem = useCartStore((state) => state.addItem);
  const showToast = useToastStore((state) => state.showToast);
  const categories = useProductStore((state) => state.categories);
  const products = useProductStore((state) => state.products);
  const isProductsLoading = useProductStore((state) => state.isProductsLoading);
  const isRefreshingProducts = useProductStore((state) => state.isRefreshingProducts);
  const isPagingProducts = useProductStore((state) => state.isPagingProducts);
  const hasNextProducts = useProductStore((state) => state.hasNextProducts);
  const loadHomeData = useProductStore((state) => state.loadHomeData);
  const loadProducts = useProductStore((state) => state.loadProducts);
  const loadMoreProducts = useProductStore((state) => state.loadMoreProducts);
  const setProductsFilters = useProductStore((state) => state.setProductsFilters);
  const productsMeta = useProductStore((state) => state.productsMeta);
  const { canViewPrices } = useApproval();
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<SearchFilter>('all');
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const [showCategoryFilters, setShowCategoryFilters] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const debouncedQuery = useDebouncedValue(query, 500);
  const presetFilter = useMemo(() => parsePresetFilter(params.presetFilter), [params.presetFilter]);
  const isListView = viewMode === 'list';

  const refreshSearch = useCallback(async () => {
    await Promise.all([
      loadHomeData({ silent: true }),
      loadProducts({
        silent: true,
        query: debouncedQuery,
        categoryId: selectedCategoryId,
        filter: activeFilter,
      }),
    ]);
  }, [activeFilter, debouncedQuery, loadHomeData, loadProducts, selectedCategoryId]);

  useRealtimeRefresh(refreshSearch, {
    enabled: Boolean(isHydrated && token),
    intervalMs: APP_CONFIG.liveSyncIntervalMs,
  });

  const onRefresh = useCallback(async () => {
    if (!token) {
      return;
    }

    await loadProducts({
      refresh: true,
      query: debouncedQuery,
      categoryId: selectedCategoryId,
      filter: activeFilter,
    });
  }, [activeFilter, debouncedQuery, loadProducts, selectedCategoryId, token]);

  const onEndReached = useCallback(() => {
    if (!hasNextProducts || isProductsLoading || isPagingProducts) {
      return;
    }
    loadMoreProducts();
  }, [hasNextProducts, isPagingProducts, isProductsLoading, loadMoreProducts]);

  const filterChips = useMemo(
    () =>
      [
        { key: 'all' as const, label: t('search.filterAll') },
        { key: 'popular' as const, label: t('search.filterPopular') },
        { key: 'best' as const, label: t('search.filterBest') },
        { key: 'new' as const, label: t('search.filterNew') },
        { key: 'price' as const, label: t('search.filterPrice') },
      ] satisfies readonly { key: SearchFilter; label: string }[],
    [t],
  );

  useEffect(() => {
    if (!isHydrated || !token) {
      return;
    }

    void setProductsFilters({
      query: debouncedQuery,
      categoryId: selectedCategoryId,
      filter: activeFilter,
    });
  }, [activeFilter, debouncedQuery, isHydrated, selectedCategoryId, setProductsFilters, token]);

  useEffect(() => {
    if (!presetFilter) {
      return;
    }

    setActiveFilter(presetFilter);
  }, [presetFilter]);

  const skeleton = useMemo(() => {
    const count = isListView ? 4 : 6;
    return Array.from({ length: count }).map((_, index) => (
      <View key={`search-skeleton-${index}`} style={isListView ? styles.productCellList : styles.productCellGrid}>
        <ProductCardSkeleton />
      </View>
    ));
  }, [isListView]);

  return (
    <AppScreen style={styles.screen}>
      <FlatList
        key={isListView ? 'list-view' : 'grid-view'}
        data={products}
        keyExtractor={(item) => item.id.toString()}
        numColumns={isListView ? 1 : 2}
        columnWrapperStyle={isListView ? undefined : styles.row}
        renderItem={({ item }: { item: Product }) => (
          <View style={isListView ? styles.productCellList : styles.productCellGrid}>
            <ProductCard
              product={item}
              canViewPrice={canViewPrices}
              layout={isListView ? 'list' : 'grid'}
              onPress={() =>
                router.push({
                  pathname: '/product/[id]',
                  params: { id: item.id },
                })
              }
              onQuickAdd={() => {
                addItem({
                  product: item,
                  quantity: 1,
                });
                showToast({
                  tone: 'success',
                  title: t('cart.addedTitle'),
                  message: t('cart.addedMessage', { name: item.name }),
                });
              }}
            />
          </View>
        )}
        ListHeaderComponent={
          <View>
            <ScreenTitle title={t('categories.title')} subtitle={t('categories.subtitle')} />

            <View style={styles.searchRow}>
              <View style={styles.searchInputWrap}>
                <SearchInput
                  value={query}
                  onChangeText={setQuery}
                  placeholder={t('categories.searchPlaceholder')}
                />
              </View>
              <Pressable
                onPress={() => setViewMode((mode) => (mode === 'card' ? 'list' : 'card'))}
                style={styles.filterButton}>
                <MaterialCommunityIcons
                  name={isListView ? 'view-grid-outline' : 'view-list-outline'}
                  size={21}
                  color={theme.colors.primaryLight}
                />
              </Pressable>
              <Pressable
                onPress={() => setShowCategoryFilters((value) => !value)}
                style={styles.filterButton}>
                <MaterialCommunityIcons name="tune-variant" size={21} color={theme.colors.primaryLight} />
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChips}>
              {filterChips.map((chip) => (
                <Pressable
                  key={chip.key}
                  onPress={() => setActiveFilter(chip.key)}
                  style={[styles.filterChip, activeFilter === chip.key ? styles.filterChipActive : undefined]}>
                  <Text style={[styles.filterChipText, activeFilter === chip.key ? styles.filterChipTextActive : undefined]}>
                    {chip.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {showCategoryFilters ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryFilterRow}>
                <Pressable
                  onPress={() => {
                    setSelectedCategoryId(null);
                  }}
                  style={[styles.categoryChip, selectedCategoryId === null ? styles.categoryChipActive : undefined]}>
                  <Text style={[styles.categoryChipLabel, selectedCategoryId === null ? styles.categoryChipLabelActive : undefined]}>
                    {t('search.filterCategoryAll')}
                  </Text>
                </Pressable>
                {categories.map((category) => (
                  <Pressable
                    key={category.id}
                    onPress={() => {
                      setSelectedCategoryId(category.id);
                    }}
                    style={[styles.categoryChip, selectedCategoryId === category.id ? styles.categoryChipActive : undefined]}>
                    <Text
                      numberOfLines={1}
                      style={[styles.categoryChipLabel, selectedCategoryId === category.id ? styles.categoryChipLabelActive : undefined]}>
                      {category.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}

            <Text style={styles.resultLabel}>
              {t('categories.resultsCountHint', { count: productsMeta?.total ?? products.length })}
            </Text>
          </View>
        }
        ListEmptyComponent={
          isProductsLoading ? (
            <View style={styles.skeletonGrid}>{skeleton}</View>
          ) : (
            <EmptyState
              icon="magnify-remove-outline"
              title={t('categories.searchEmptyTitle')}
              message={t('categories.searchEmptyMessage')}
            />
          )
        }
        ListFooterComponent={
          isPagingProducts ? <View style={styles.skeletonGrid}>{skeleton.slice(0, 2)}</View> : <View style={styles.footerSpace} />
        }
        onEndReachedThreshold={0.35}
        onEndReached={onEndReached}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshingProducts}
            onRefresh={onRefresh}
            tintColor={theme.colors.primaryLight}
            colors={[theme.colors.primaryLight]}
            progressBackgroundColor="rgba(8, 22, 43, 0.94)"
          />
        }
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        windowSize={10}
        removeClippedSubviews
        contentContainerStyle={styles.content}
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
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  searchInputWrap: {
    flex: 1,
  },
  filterButton: {
    width:35,
    height: 40,
    marginBottom: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.soft,
  },
  filterChips: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    paddingRight: theme.spacing.sm,
  },
  filterChip: {
    minHeight: 38,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: 'rgba(17, 32, 60, 0.74)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.38)',
    borderColor: 'rgba(132, 193, 255, 0.58)',
  },
  filterChipText: {
    fontFamily: theme.typography.body,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.bodySm,
  },
  filterChipTextActive: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
  },
  categoryFilterRow: {
    gap: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
    paddingRight: theme.spacing.sm,
  },
  categoryChip: {
    maxWidth: 170,
    minHeight: 36,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: 'rgba(12, 24, 44, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryChipActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.28)',
    borderColor: 'rgba(132, 193, 255, 0.52)',
  },
  categoryChipLabel: {
    fontFamily: theme.typography.body,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.bodySm,
  },
  categoryChipLabelActive: {
    color: theme.colors.textPrimary,
    fontFamily: theme.typography.heading,
  },
  resultLabel: {
    ...theme.text.muted,
    marginTop: 4,
    marginBottom: theme.spacing.md,
  },
  row: {
    justifyContent: 'space-between',
  },
  productCellGrid: {
    width: '48%',
    marginBottom: theme.spacing.md,
  },
  productCellList: {
    width: '100%',
    marginBottom: theme.spacing.md,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  footerSpace: {
    height: theme.spacing.xl + 48,
  },
});
