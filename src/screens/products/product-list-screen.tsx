import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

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

const CARD_ROW_HEIGHT = theme.card.heights.product + theme.spacing.md;

export default function ProductListScreen() {
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const addItem = useCartStore((state) => state.addItem);
  const showToast = useToastStore((state) => state.showToast);
  const products = useProductStore((state) => state.products);
  const isProductsLoading = useProductStore((state) => state.isProductsLoading);
  const isRefreshingProducts = useProductStore((state) => state.isRefreshingProducts);
  const isPagingProducts = useProductStore((state) => state.isPagingProducts);
  const hasNextProducts = useProductStore((state) => state.hasNextProducts);
  const loadProducts = useProductStore((state) => state.loadProducts);
  const loadMoreProducts = useProductStore((state) => state.loadMoreProducts);
  const setProductsFilters = useProductStore((state) => state.setProductsFilters);
  const productsMeta = useProductStore((state) => state.productsMeta);
  const { canViewPrices } = useApproval();
  const { t } = useTranslation();
  const [skuQuery, setSkuQuery] = useState('');
  const debouncedSku = useDebouncedValue(skuQuery, 500);

  useRealtimeRefresh(() => loadProducts({ silent: true }), {
    enabled: Boolean(isHydrated && token),
    intervalMs: APP_CONFIG.liveSyncIntervalMs,
  });

  useEffect(() => {
    if (!isHydrated || !token) {
      return;
    }

    setProductsFilters({
      query: debouncedSku,
      categoryId: null,
      filter: 'all',
    });
  }, [debouncedSku, isHydrated, setProductsFilters, token]);

  const onEndReached = useCallback(() => {
    if (!hasNextProducts || isProductsLoading || isPagingProducts) {
      return;
    }
    loadMoreProducts();
  }, [hasNextProducts, isPagingProducts, isProductsLoading, loadMoreProducts]);

  const skeleton = useMemo(
    () =>
      Array.from({ length: 6 }).map((_, index) => (
        <View key={`skeleton-${index}`} style={styles.productCell}>
          <ProductCardSkeleton />
        </View>
      )),
    [],
  );

  return (
    <AppScreen style={styles.screen}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={styles.row}
        renderItem={({ item }: { item: Product }) => (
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
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <ScreenTitle title={t('productList.title')} subtitle={t('productList.subtitle')} />
            <SearchInput value={skuQuery} onChangeText={setSkuQuery} placeholder={t('productList.searchPlaceholder')} />
            <Text style={styles.resultLabel}>
              {t('productList.resultLabel', { count: productsMeta?.total ?? products.length })}
            </Text>
          </View>
        }
        ListEmptyComponent={
          isProductsLoading ? (
            <View style={styles.skeletonGrid}>{skeleton}</View>
          ) : (
            <EmptyState
              icon="barcode-off"
              title={t('productList.emptyTitle')}
              message={t('productList.emptyMessage')}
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
            onRefresh={() => {
              if (!token) {
                return;
              }
              void loadProducts(true);
            }}
            tintColor={theme.colors.primaryLight}
            colors={[theme.colors.primaryLight]}
            progressBackgroundColor="rgba(8, 22, 43, 0.94)"
          />
        }
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={10}
        removeClippedSubviews
        updateCellsBatchingPeriod={30}
        getItemLayout={(_, index) => ({
          length: CARD_ROW_HEIGHT,
          offset: CARD_ROW_HEIGHT * Math.floor(index / 2),
          index,
        })}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
  },
  listContent: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xl + 112,
  },
  row: {
    justifyContent: 'space-between',
  },
  productCell: {
    width: '48%',
    marginBottom: theme.spacing.md,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  resultLabel: {
    ...theme.text.muted,
    marginBottom: theme.spacing.md,
  },
  footerSpace: {
    height: theme.spacing.xl + 48,
  },
});
