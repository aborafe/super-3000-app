import { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppScreen } from '@/src/components/layout/app-screen';
import { ProductCard } from '@/src/components/product/product-card';
import { EmptyState } from '@/src/components/ui/empty-state';
import { ScreenTitle } from '@/src/components/ui/screen-title';
import { theme } from '@/src/constants/theme';
import { useApproval } from '@/src/hooks/use-approval';
import { useAdaptiveLayout } from '@/src/hooks/use-adaptive-layout';
import { useTranslation } from '@/src/i18n/use-translation';
import { useCartStore } from '@/src/store/cartStore';
import { useFavoritesStore } from '@/src/store/favorites.store';
import { useToastStore } from '@/src/store/toastStore';

export default function FavoritesScreen() {
  const addItem = useCartStore((state) => state.addItem);
  const favoriteIds = useFavoritesStore((state) => state.favoriteIds);
  const favoritesById = useFavoritesStore((state) => state.favoritesById);
  const showToast = useToastStore((state) => state.showToast);
  const { canViewPrices } = useApproval();
  const { horizontalPadding, listBottomPadding } = useAdaptiveLayout();
  const { t } = useTranslation();

  const products = useMemo(
    () => favoriteIds.map((id) => favoritesById[id]).filter((item): item is NonNullable<typeof item> => Boolean(item)),
    [favoriteIds, favoritesById],
  );

  return (
    <AppScreen style={styles.screen}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={styles.row}
        renderItem={({ item }) => (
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
        ListHeaderComponent={
          <View>
            <ScreenTitle title={t('favorites.title')} subtitle={t('favorites.subtitle')} />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="heart-off-outline"
            title={t('favorites.emptyTitle')}
            message={t('favorites.emptyMessage')}
          />
        }
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: listBottomPadding }]}
        showsVerticalScrollIndicator={false}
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
});
