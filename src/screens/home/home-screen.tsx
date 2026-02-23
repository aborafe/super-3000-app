import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { AppScreen } from '@/src/components/layout/app-screen';
import { CategoryCard } from '@/src/components/product/category-card';
import { ProductCard } from '@/src/components/product/product-card';
import { ProductCardSkeleton } from '@/src/components/product/product-card-skeleton';
import { EmptyState } from '@/src/components/ui/empty-state';
import { SectionHeader } from '@/src/components/ui/section-header';
import { APP_CONFIG } from '@/src/constants/config';
import { theme } from '@/src/constants/theme';
import { useApproval } from '@/src/hooks/use-approval';
import { useAdaptiveLayout } from '@/src/hooks/use-adaptive-layout';
import { useRealtimeRefresh } from '@/src/hooks/use-realtime-refresh';
import { useTranslation } from '@/src/i18n/use-translation';
import { registerPushToken } from '@/src/services/auth';
import { registerForPushNotifications } from '@/src/services/notifications';
import { useAuthStore } from '@/src/store/authStore';
import { useCartStore } from '@/src/store/cartStore';
import { useNotificationsStore } from '@/src/store/notifications.store';
import { useProductStore } from '@/src/store/product.store';
import { useToastStore } from '@/src/store/toastStore';
import { Product } from '@/src/types/product';

const CATEGORY_CARD_WIDTH = 138;
type HomeSearchFilter = 'popular' | 'best' | 'new' | 'price';

export default function HomeScreen() {
  const user = useAuthStore((state) => state.user);
  const setPushToken = useAuthStore((state) => state.setPushToken);
  const markNotificationsPrompted = useAuthStore((state) => state.markNotificationsPrompted);
  const hasPromptedNotifications = useAuthStore((state) => state.hasPromptedNotifications);
  const addItem = useCartStore((state) => state.addItem);
  const unreadNotifications = useNotificationsStore((state) => state.unreadCount);
  const showToast = useToastStore((state) => state.showToast);
  const categories = useProductStore((state) => state.categories);
  const products = useProductStore((state) => state.products);
  const isHomeLoading = useProductStore((state) => state.isHomeLoading);
  const isRefreshingHome = useProductStore((state) => state.isRefreshingHome);
  const isRefreshingProducts = useProductStore((state) => state.isRefreshingProducts);
  const isProductsLoading = useProductStore((state) => state.isProductsLoading);
  const isPagingProducts = useProductStore((state) => state.isPagingProducts);
  const hasNextProducts = useProductStore((state) => state.hasNextProducts);
  const productsMeta = useProductStore((state) => state.productsMeta);
  const loadHomeData = useProductStore((state) => state.loadHomeData);
  const loadProducts = useProductStore((state) => state.loadProducts);
  const loadMoreProducts = useProductStore((state) => state.loadMoreProducts);
  const { canViewPrices } = useApproval();
  const { horizontalPadding, isSmallPhone, isTablet, listBottomPadding } = useAdaptiveLayout();
  const { t } = useTranslation();
  const [showQuickFilters, setShowQuickFilters] = useState(false);
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const categoryCardWidth = isTablet ? 168 : isSmallPhone ? 124 : CATEGORY_CARD_WIDTH;
  const isListView = viewMode === 'list';

  const refreshAll = useCallback(async () => {
    await Promise.all([
      loadHomeData({ silent: true }),
      loadProducts({
        silent: true,
        query: '',
        categoryId: null,
        filter: 'all',
      }),
    ]);
  }, [loadHomeData, loadProducts]);

  const pullRefreshAll = useCallback(async () => {
    await Promise.all([
      loadHomeData(true),
      loadProducts({
        refresh: true,
        query: '',
        categoryId: null,
        filter: 'all',
      }),
    ]);
  }, [loadHomeData, loadProducts]);

  useRealtimeRefresh(refreshAll, {
    enabled: Boolean(user),
    intervalMs: APP_CONFIG.liveSyncIntervalMs * 2,
  });

  useEffect(() => {
    if (!user || hasPromptedNotifications) {
      return;
    }

    let active = true;

    async function enableNotifications() {
      let shouldMarkPrompted = true;
      try {
        const result = await registerForPushNotifications();
        if (!active) {
          return;
        }

        if (result.token) {
          await setPushToken(result.token);
          await registerPushToken(result.token);
          if (active) {
            showToast({
              tone: 'success',
              title: t('home.notificationsEnabledTitle'),
              message: t('home.notificationsEnabledMessage'),
            });
          }
          return;
        }

        showToast({
          tone: 'info',
          title: t('home.notificationPromptTitle'),
          message: t('home.notificationsSkippedMessage'),
        });
      } catch {
        if (!active) {
          return;
        }
        shouldMarkPrompted = false;
        showToast({
          tone: 'error',
          title: t('home.notificationPromptTitle'),
          message: t('home.notificationsFailedMessage'),
        });
      } finally {
        if (active && shouldMarkPrompted) {
          await markNotificationsPrompted();
        }
      }
    }

    enableNotifications();

    return () => {
      active = false;
    };
  }, [hasPromptedNotifications, markNotificationsPrompted, setPushToken, showToast, t, user]);

  const goToProduct = useCallback((productId: string) => {
    router.push({
      pathname: '/product/[id]',
      params: { id: productId },
    });
  }, []);

  const quickAdd = useCallback(
    (product: Product) => {
      addItem({
        product,
        quantity: 1,
      });
      showToast({
        tone: 'success',
        title: t('cart.addedTitle'),
        message: t('cart.addedMessage', { name: product.name }),
      });
    },
    [addItem, showToast, t],
  );

  const onEndReached = useCallback(() => {
    if (!hasNextProducts || isPagingProducts || isProductsLoading) {
      return;
    }

    loadMoreProducts();
  }, [hasNextProducts, isPagingProducts, isProductsLoading, loadMoreProducts]);

  const goToSearch = useCallback((filter?: HomeSearchFilter) => {
    if (filter) {
      router.push({
        pathname: '/(tabs)/categories',
        params: {
          presetFilter: filter,
        },
      });
      return;
    }

    router.push('/(tabs)/categories');
  }, []);

  const goToNotifications = useCallback(() => {
    router.push('/(tabs)/notifications');
  }, []);

  const quickFilters = useMemo(
    () =>
      [
        { key: 'popular' as const, label: t('search.filterPopular') },
        { key: 'best' as const, label: t('search.filterBest') },
        { key: 'new' as const, label: t('search.filterNew') },
        { key: 'price' as const, label: t('search.filterPrice') },
      ] satisfies readonly { key: HomeSearchFilter; label: string }[],
    [t],
  );

  const categoriesList = useMemo(
    () => (
      <FlatList
        horizontal
        data={categories}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={categoryCardWidth + theme.spacing.sm}
        decelerationRate="fast"
        contentContainerStyle={styles.categoriesList}
        renderItem={({ item }) => (
          <View style={[styles.categoryItem, { width: categoryCardWidth }]}>
            <CategoryCard
              category={item}
              onPress={() =>
                router.push({
                  pathname: '/category/[id]',
                  params: { id: item.id },
                })
              }
            />
          </View>
        )}
      />
    ),
    [categories, categoryCardWidth],
  );

  const skeletonRows = useMemo(
    () =>
      Array.from({ length: 4 }).map((_, index) => (
        <View key={`home-skeleton-${index}`} style={styles.productCell}>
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
        renderItem={({ item }) => (
          <View style={styles.productCell}>
            <ProductCard
              product={item}
              canViewPrice={canViewPrices}
              layout={isListView ? 'list' : 'grid'}
              onPress={() => goToProduct(item.id)}
              onQuickAdd={() => quickAdd(item)}
            />
          </View>
        )}
        ListHeaderComponent={
          <View>
            <View style={styles.welcomeRow}>
              <View style={styles.welcomeTextWrap}>
                <Text style={styles.welcomeTitle}>{t('home.greetingTitle', { name: user?.name ?? t('common.partner') })}</Text>
                <Text style={styles.welcomeMessage}>{t('home.greetingMessage')}</Text>
              </View>

              <Pressable onPress={goToNotifications} style={styles.notificationsButton}>
                <MaterialCommunityIcons name="bell-outline" size={24} color={theme.colors.primaryLight} />
                <Text style={styles.notificationsLabel}>{t('tabs.notifications')}</Text>
                {unreadNotifications > 0 ? (
                  <View style={styles.notificationsBadge}>
                    <Text style={styles.notificationsBadgeText}>{unreadNotifications > 99 ? '99+' : unreadNotifications}</Text>
                  </View>
                ) : null}
              </Pressable>
            </View>

            <View style={styles.searchRow}>
              <Pressable onPress={() => goToSearch()} style={styles.searchBarButton}>
                <MaterialCommunityIcons name="magnify" size={21} color={theme.colors.primaryLight} />
                <Text style={styles.searchPlaceholder}>{t('home.searchPlaceholder')}</Text>
              </Pressable>

              <Pressable
                onPress={() => setShowQuickFilters((value) => !value)}
                style={[styles.searchFilterButton, showQuickFilters ? styles.searchFilterButtonActive : undefined]}>
                <MaterialCommunityIcons
                  name="tune-variant"
                  size={21}
                  color={showQuickFilters ? theme.colors.textPrimary : theme.colors.primaryLight}
                />
              </Pressable>

              <Pressable
                onPress={() => setViewMode((mode) => (mode === 'card' ? 'list' : 'card'))}
                style={styles.searchFilterButton}>
                <MaterialCommunityIcons
                  name={isListView ? 'view-grid-outline' : 'view-list-outline'}
                  size={21}
                  color={theme.colors.primaryLight}
                />
              </Pressable>
            </View>

            {showQuickFilters ? (
              <View style={styles.quickFiltersWrap}>
                {quickFilters.map((filter) => (
                  <Pressable
                    key={filter.key}
                    onPress={() => {
                      setShowQuickFilters(false);
                      goToSearch(filter.key);
                    }}
                    style={styles.quickFilterChip}>
                    <Text style={styles.quickFilterText}>{filter.label}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <SectionHeader
              title={t('home.categoriesTitle')}
              actionLabel={t('home.seeAll')}
              onActionPress={() => router.push('/(tabs)/categories')}
            />
            {isHomeLoading && categories.length === 0 ? (
              <View style={styles.categoriesLoading}>{skeletonRows.slice(0, 2)}</View>
            ) : (
              categoriesList
            )}

            <View style={styles.productsHeader}>
              <SectionHeader
                title={t('home.allProductsTitle')}
                hint={t('home.allProductsHint', { count: productsMeta?.total ?? products.length })}
              />
            </View>
          </View>
        }
        ListEmptyComponent={
          isProductsLoading ? (
            <View style={styles.skeletonWrap}>{skeletonRows}</View>
          ) : (
            <EmptyState
              icon="package-variant-closed-remove"
              title={t('productList.emptyTitle')}
              message={t('productList.emptyMessage')}
            />
          )
        }
        ListFooterComponent={
          isPagingProducts ? <View style={styles.skeletonWrap}>{skeletonRows.slice(0, 2)}</View> : <View style={styles.footerSpace} />
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshingHome || isRefreshingProducts}
            onRefresh={pullRefreshAll}
            tintColor={theme.colors.primaryLight}
            colors={[theme.colors.primaryLight]}
            progressBackgroundColor="rgba(8, 22, 43, 0.94)"
          />
        }
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: listBottomPadding }]}
        onEndReachedThreshold={0.35}
        onEndReached={onEndReached}
        showsVerticalScrollIndicator={false}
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
  },
  welcomeRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginBottom: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
  welcomeTextWrap: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: 'rgba(18, 36, 68, 0.68)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  welcomeTitle: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.h2,
  },
  welcomeMessage: {
    ...theme.text.muted,
    marginTop: 6,
    lineHeight: 22,
    color: '#D6E8FF',
  },
  notificationsButton: {
    width: 96,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    backgroundColor: 'rgba(18, 36, 68, 0.68)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    position: 'relative',
    ...theme.shadow.soft,
  },
  notificationsLabel: {
    fontFamily: theme.typography.body,
    fontSize: theme.typography.bodySm,
    color: theme.colors.textSecondary,
  },
  notificationsBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E11D48',
  },
  notificationsBadgeText: {
    color: '#FFFFFF',
    fontFamily: theme.typography.heading,
    fontSize: 10,
    includeFontPadding: false,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  searchBarButton: {
    flex: 1,
    minHeight: 56,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.glass,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    ...theme.shadow.soft,
  },
  searchPlaceholder: {
    fontFamily: theme.typography.body,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.bodyLg,
  },
  searchFilterButton: {
    width: 35,
    height: 40,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadow.soft,
  },
  searchFilterButtonActive: {
    backgroundColor: 'rgba(59, 130, 246, 0.32)',
    borderColor: 'rgba(132, 193, 255, 0.64)',
  },
  quickFiltersWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  quickFilterChip: {
    minHeight: 36,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radius.pill,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: 'rgba(14, 30, 56, 0.74)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickFilterText: {
    fontFamily: theme.typography.body,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.bodySm,
  },
  categoriesList: {
    paddingRight: theme.spacing.sm,
    paddingBottom: theme.spacing.sm,
  },
  categoryItem: {
    width: CATEGORY_CARD_WIDTH,
    marginRight: theme.spacing.sm,
  },
  categoriesLoading: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  productsHeader: {
    marginTop: theme.spacing.xl,
  },
  productCell: {
    marginBottom: theme.spacing.md,
  },
  skeletonWrap: {
    gap: theme.spacing.sm,
  },
  footerSpace: {
    height: theme.spacing.xl + 48,
  },
});
