import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { useLocalSearchParams, router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { AppScreen } from '@/src/components/layout/app-screen';
import { EmptyState } from '@/src/components/ui/empty-state';
import { MetalButton } from '@/src/components/ui/metal-button';
import { PriceDisplay } from '@/src/components/ui/price-display';
import { QuantityStepper } from '@/src/components/ui/quantity-stepper';
import { ScreenTitle } from '@/src/components/ui/screen-title';
import { APP_CONFIG } from '@/src/constants/config';
import { theme } from '@/src/constants/theme';
import { useApproval } from '@/src/hooks/use-approval';
import { useRealtimeRefresh } from '@/src/hooks/use-realtime-refresh';
import { useTranslation } from '@/src/i18n/use-translation';
import { getProductsByCategory } from '@/src/services/catalog';
import { useAuthStore } from '@/src/store/authStore';
import { useCartStore } from '@/src/store/cartStore';
import { useProductStore } from '@/src/store/product.store';
import { useToastStore } from '@/src/store/toastStore';
import { Product } from '@/src/types/product';
import { formatCurrency } from '@/src/utils/format';
import { getTierPriceForQuantity } from '@/src/utils/pricing';

type DetailsTab = 'description' | 'specifications';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

interface SuggestionCardProps {
  product: Product;
  onPress: () => void;
}

function SuggestionCard({ product, onPress }: SuggestionCardProps) {
  const pressed = useSharedValue(0);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: withTiming(pressed.value ? 0.97 : 1, { duration: 150 }),
      },
    ],
  }));

  return (
    <AnimatedPressable
      onPress={onPress}
      onPressIn={() => {
        pressed.value = 1;
      }}
      onPressOut={() => {
        pressed.value = 0;
      }}
      style={[styles.suggestionCard, animatedStyle]}>
      <View style={styles.suggestionImagePlate}>
        <Image source={{ uri: product.imageUrl }} style={styles.suggestionImage} contentFit="contain" transition={120} />
      </View>
      <Text numberOfLines={1} style={styles.suggestionName}>
        {product.name}
      </Text>
      <Text style={styles.suggestionPrice}>{formatCurrency(product.basePrice)}</Text>
    </AnimatedPressable>
  );
}

export default function ProductDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const token = useAuthStore((state) => state.token);
  const isHydrated = useAuthStore((state) => state.isHydrated);
  const getProductById = useProductStore((state) => state.getProductById);
  const addItem = useCartStore((state) => state.addItem);
  const showToast = useToastStore((state) => state.showToast);
  const { canViewPrices } = useApproval();
  const { isArabic, t } = useTranslation();
  const { width } = useWindowDimensions();
  const [product, setProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailsTab>('description');
  const [tabContainerWidth, setTabContainerWidth] = useState(0);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const isMountedRef = useRef(true);
  const tabProgress = useSharedValue(0);
  const handleBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)');
  }, []);

  useEffect(() => {
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    tabProgress.value = withTiming(activeTab === 'description' ? 0 : 1, {
      duration: 220,
    });
  }, [activeTab, tabProgress]);

  const indicatorStyle = useAnimatedStyle(() => {
    const half = tabContainerWidth / 2;
    return {
      transform: [
        {
          translateX: withTiming(tabProgress.value * half, { duration: 220 }),
        },
      ],
    };
  });

  const refreshProduct = useCallback(
    async (forceRefresh: boolean) => {
      if (!id || !token || !isHydrated) {
        if (isMountedRef.current) {
          setIsLoading(false);
        }
        return;
      }

      const item = await getProductById(id, undefined, forceRefresh);
      if (isMountedRef.current) {
        setProduct(item);
        setIsLoading(false);
      }
    },
    [getProductById, id, isHydrated, token],
  );

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadProduct() {
      if (!id || !token || !isHydrated) {
        setProduct(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      const item = await getProductById(id, controller.signal, true);
      if (active) {
        setProduct(item);
        setIsLoading(false);
      }
    }

    loadProduct();

    return () => {
      active = false;
      controller.abort();
    };
  }, [getProductById, id, isHydrated, token]);

  useRealtimeRefresh(() => refreshProduct(true), {
    enabled: Boolean(id && isHydrated && token),
    intervalMs: APP_CONFIG.liveSyncIntervalMs,
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadSuggestions() {
      if (!token || !isHydrated || !product?.categoryId) {
        setSuggestions([]);
        return;
      }

      try {
        const response = await getProductsByCategory({
          categoryId: product.categoryId,
          page: 1,
          pageSize: 16,
          signal: controller.signal,
        });

        if (!active) {
          return;
        }

        const next = response.data.items.filter((item) => item.id !== product.id).slice(0, 12);
        setSuggestions(next);
      } catch {
        if (active) {
          setSuggestions([]);
        }
      }
    }

    loadSuggestions();

    return () => {
      active = false;
      controller.abort();
    };
  }, [isHydrated, product?.categoryId, product?.id, token]);

  const currentTierPrice = useMemo(() => {
    if (!product) {
      return 0;
    }
    return getTierPriceForQuantity(product.tierPricing, quantity);
  }, [product, quantity]);

  const galleryImages = useMemo(() => {
    if (!product) {
      return [];
    }

    const candidates = [product.coverImageUrl, ...(product.images ?? []), product.imageUrl].filter(
      (item): item is string => Boolean(item && item.trim()),
    );

    return Array.from(new Set(candidates));
  }, [product]);

  const specs = useMemo(
    () =>
      product
        ? [
            { label: t('productDetails.specBrand'), value: product.brand },
            { label: t('productDetails.specSku'), value: product.sku },
            { label: t('productDetails.specStock'), value: String(product.stock) },
            { label: t('productDetails.specUnit'), value: product.unitLabel },
          ]
        : [],
    [product, t],
  );
  const heroWidth = Math.max(width - theme.spacing.md * 2, 280);

  if (isLoading) {
    return (
      <AppScreen>
        <ScreenTitle title={t('productDetails.title')} subtitle={t('productDetails.loadingSubtitle')} />
      </AppScreen>
    );
  }

  if (!product) {
    return (
      <AppScreen>
        <EmptyState
          icon="package-variant-remove"
          title={t('productDetails.notFoundTitle')}
          message={t('productDetails.notFoundMessage')}
        />
      </AppScreen>
    );
  }

  return (
    <AppScreen scroll>
      <Pressable onPress={handleBack} style={styles.backButton}>
        <Text style={styles.backLabel}>
          {isArabic ? `→ ${t('productDetails.backToInventory')}` : `← ${t('productDetails.backToInventory')}`}
        </Text>
      </Pressable>

      <View style={styles.heroStack}>
        <View style={[styles.heroLayer, styles.heroLayerOne]} />
        <View style={[styles.heroLayer, styles.heroLayerTwo]} />
        <View style={[styles.heroLayer, styles.heroLayerThree]} />
        <FlatList
          horizontal
          pagingEnabled
          data={galleryImages}
          keyExtractor={(item, index) => `${item}-${index}`}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => (
            <Image source={{ uri: item }} style={[styles.heroImage, { width: heroWidth }]} contentFit="contain" transition={160} />
          )}
          onMomentumScrollEnd={(event) => {
            const index = Math.round(event.nativeEvent.contentOffset.x / event.nativeEvent.layoutMeasurement.width);
            setGalleryIndex(index);
          }}
        />
        <View style={styles.heroDots}>
          {galleryImages.map((image, index) => (
            <View key={`${image}-dot`} style={[styles.heroDot, index === galleryIndex ? styles.heroDotActive : undefined]} />
          ))}
        </View>
      </View>

      <View style={styles.metaCard}>
        <ScreenTitle title={product.name} subtitle={product.brand} />
        <View style={styles.priceRow}>
          <PriceDisplay amount={currentTierPrice} approved={canViewPrices} unit={product.unitLabel} />
          <Text style={styles.stock}>{t('productDetails.stock', { count: product.stock })}</Text>
        </View>
      </View>

      <View style={styles.tabsShell} onLayout={(event) => setTabContainerWidth(event.nativeEvent.layout.width)}>
        <Animated.View style={[styles.tabIndicator, indicatorStyle, tabContainerWidth > 0 ? { width: tabContainerWidth / 2 } : undefined]} />
        <Pressable onPress={() => setActiveTab('description')} style={styles.tabButton}>
          <Text style={[styles.tabLabel, activeTab === 'description' ? styles.tabLabelActive : undefined]}>
            {t('productDetails.descriptionTab')}
          </Text>
        </Pressable>
        <Pressable onPress={() => setActiveTab('specifications')} style={styles.tabButton}>
          <Text style={[styles.tabLabel, activeTab === 'specifications' ? styles.tabLabelActive : undefined]}>
            {t('productDetails.specificationTab')}
          </Text>
        </Pressable>
      </View>

      <View style={styles.tabBody}>
        {activeTab === 'description' ? (
          <Text style={styles.description}>{product.description || t('productDetails.descriptionFallback')}</Text>
        ) : (
          specs.map((item) => (
            <View key={item.label} style={styles.specRow}>
              <Text style={styles.specLabel}>{item.label}</Text>
              <Text style={styles.specValue}>{item.value}</Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.purchaseCard}>
        <Text style={styles.sectionTitle}>{t('productDetails.orderQuantity')}</Text>
        <QuantityStepper value={quantity} onChange={setQuantity} max={9999} />
        <MetalButton
          style={styles.cartButton}
          label={t('productDetails.addToCart')}
          onPress={() => {
            addItem({
              product,
              quantity,
            });
            showToast({
              tone: 'success',
              title: t('cart.addedTitle'),
              message: t('cart.addedMessage', { name: product.name }),
            });
          }}
        />
      </View>

      {suggestions.length > 0 ? (
        <View style={styles.suggestionsSection}>
          <Text style={styles.sectionTitle}>{t('productDetails.youMayAlsoLike')}</Text>
          <FlatList
            horizontal
            data={suggestions}
            keyExtractor={(item) => item.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.suggestionsRow}
            renderItem={({ item }) => (
              <SuggestionCard
                product={item}
                onPress={() =>
                  router.push({
                    pathname: '/product/[id]',
                    params: { id: item.id },
                  })
                }
              />
            )}
          />
        </View>
      ) : null}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: theme.spacing.sm,
  },
  backLabel: {
    fontFamily: theme.typography.body,
    color: theme.colors.primaryLight,
    fontSize: theme.typography.bodyMd,
  },
  heroStack: {
    position: 'relative',
    height: 300,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    marginBottom: theme.spacing.lg,
    ...theme.shadow.strong,
  },
  heroLayer: {
    position: 'absolute',
    borderRadius: theme.radius.lg,
    left: 24,
    right: 24,
    height: 280,
  },
  heroLayerOne: {
    top: 14,
    backgroundColor: 'rgba(28, 52, 95, 0.42)',
  },
  heroLayerTwo: {
    top: 26,
    left: 14,
    right: 14,
    backgroundColor: 'rgba(25, 64, 120, 0.38)',
  },
  heroLayerThree: {
    top: 40,
    left: 6,
    right: 6,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
  },
  heroImage: {
    width: 340,
    height: 300,
  },
  heroDots: {
    position: 'absolute',
    bottom: theme.spacing.md,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  heroDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  heroDotActive: {
    width: 20,
    backgroundColor: theme.colors.primaryLight,
  },
  metaCard: {
    ...theme.card.surface,
    borderRadius: theme.radius.lg,
    padding: theme.card.padding.normal,
    marginBottom: theme.spacing.md,
    ...theme.shadow.medium,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
  },
  stock: {
    ...theme.text.muted,
    color: '#A8D6B0',
  },
  tabsShell: {
    flexDirection: 'row',
    position: 'relative',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceAlt,
    overflow: 'hidden',
    marginBottom: theme.spacing.sm,
  },
  tabIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(92, 169, 255, 0.34)',
  },
  tabButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontFamily: theme.typography.body,
    color: theme.colors.textSecondary,
    fontSize: theme.typography.bodyMd,
  },
  tabLabelActive: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
  },
  tabBody: {
    ...theme.card.surface,
    borderRadius: theme.radius.lg,
    padding: theme.card.padding.normal,
    marginBottom: theme.spacing.lg,
  },
  description: {
    ...theme.text.body,
    lineHeight: 24,
    color: '#D8E6FA',
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(129, 177, 245, 0.2)',
  },
  specLabel: {
    ...theme.text.muted,
    color: '#BDD0EA',
  },
  specValue: {
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
  },
  purchaseCard: {
    ...theme.card.surface,
    borderRadius: theme.radius.lg,
    padding: theme.card.padding.normal,
    marginBottom: theme.spacing.lg,
    ...theme.shadow.medium,
  },
  sectionTitle: {
    ...theme.text.sectionTitle,
    marginBottom: theme.spacing.sm,
  },
  cartButton: {
    marginTop: theme.spacing.md,
  },
  suggestionsSection: {
    marginBottom: theme.spacing.xl + 112,
  },
  suggestionsRow: {
    paddingRight: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  suggestionCard: {
    width: 152,
    minHeight: 182,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.glass,
    padding: theme.spacing.sm,
    ...theme.shadow.soft,
  },
  suggestionImagePlate: {
    width: '100%',
    height: 96,
    borderRadius: theme.radius.md,
    backgroundColor: '#F6FAFF',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.34)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionImage: {
    width: '84%',
    height: '84%',
  },
  suggestionName: {
    marginTop: theme.spacing.sm,
    fontFamily: theme.typography.heading,
    color: theme.colors.textPrimary,
    fontSize: theme.typography.bodyMd,
  },
  suggestionPrice: {
    marginTop: 4,
    fontFamily: theme.typography.heading,
    color: theme.colors.primaryLight,
    fontSize: theme.typography.bodyMd,
  },
});
