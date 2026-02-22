import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { OrderConfirmSheet } from '@/src/components/checkout/order-confirm-sheet';
import { AppScreen } from '@/src/components/layout/app-screen';
import { CartItemRow } from '@/src/components/product/cart-item-row';
import { EmptyState } from '@/src/components/ui/empty-state';
import { MetalButton } from '@/src/components/ui/metal-button';
import { theme } from '@/src/constants/theme';
import { useApproval } from '@/src/hooks/use-approval';
import { useAdaptiveLayout } from '@/src/hooks/use-adaptive-layout';
import { useTranslation } from '@/src/i18n/use-translation';
import { useAuthStore } from '@/src/store/authStore';
import { useCartStore } from '@/src/store/cartStore';
import { useOrdersStore } from '@/src/store/orders.store';
import { CheckoutRequest } from '@/src/types/order';
import { formatCurrency } from '@/src/utils/format';

interface CartFeedback {
  status: 'error';
  message: string;
}

export default function CartScreen() {
  const user = useAuthStore((state) => state.user);
  const items = useCartStore((state) => state.items);
  const updateQty = useCartStore((state) => state.updateQty);
  const removeItem = useCartStore((state) => state.removeItem);
  const clearCart = useCartStore((state) => state.clearCart);
  const checkoutDraftId = useCartStore((state) => state.checkoutDraftId);
  const ensureCheckoutDraftId = useCartStore((state) => state.ensureCheckoutDraftId);
  const placeOrder = useOrdersStore((state) => state.placeOrder);
  const isSubmitting = useOrdersStore((state) => state.isSubmitting);
  const { canCheckout, canViewPrices } = useApproval();
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState<CartFeedback | null>(null);
  const [isConfirmSheetVisible, setIsConfirmSheetVisible] = useState(false);
  const { horizontalPadding, listBottomPadding } = useAdaptiveLayout();
  const { width } = useWindowDimensions();
  const compactLayout = width < 390;
  const stackedBottomBar = width < 360;

  const contactAddress = useMemo(() => {
    if (!user) {
      return t('checkout.fallbackAddress');
    }

    const city = user.city && user.city !== 'N/A' ? user.city : null;
    const primaryName = user.business_name || user.companyName || user.name || null;
    const lines = [primaryName, city, user.phone, user.email].filter(
      (line): line is string => Boolean(line && line.trim()),
    );

    return lines.length > 0 ? lines.join(', ') : t('checkout.fallbackAddress');
  }, [t, user]);

  const summary = useMemo(
    () =>
      items.reduce(
        (acc, item) => ({
          subtotal: acc.subtotal + item.quantity * item.selectedPrice,
          units: acc.units + item.quantity,
        }),
        { subtotal: 0, units: 0 },
      ),
    [items],
  );
  const total = summary.subtotal;
  const canPlaceOrder = items.length > 0 && canCheckout && !isSubmitting;
  const defaultCheckoutDraft = useMemo<CheckoutRequest>(
    () => ({
      name: user?.name || undefined,
      phone: user?.phone || undefined,
      whatsapp: user?.whatsapp || undefined,
      email: user?.email || undefined,
      city: user?.city || undefined,
      address: contactAddress,
      shippingAddress: contactAddress,
      billingAddress: contactAddress,
      billingPaymentMethod: 'cash',
      notes: undefined,
    }),
    [contactAddress, user?.city, user?.email, user?.name, user?.phone, user?.whatsapp],
  );

  function openOrderConfirmSheet() {
    if (!canPlaceOrder) {
      return;
    }

    setFeedback(null);
    setIsConfirmSheetVisible(true);
  }

  async function submitOrderFromSheet(checkout: CheckoutRequest) {
    if (!canPlaceOrder) {
      return;
    }

    setFeedback(null);
    setIsConfirmSheetVisible(false);
    const draftId = checkoutDraftId ?? ensureCheckoutDraftId();
    const order = await placeOrder({
      items,
      totalAmount: total,
      idempotencyKey: `super3000-${draftId}`,
      checkout,
    });

    if (!order) {
      const latestOrderError = useOrdersStore.getState().errorMessage;
      setFeedback({
        status: 'error',
        message: latestOrderError || t('checkout.orderFailedMessage'),
      });
      return;
    }

    clearCart();
    router.replace({
      pathname: '/order-success',
      params: {
        id: order.id,
        orderNumber: order.orderNumber,
      },
    });
  }

  function closeError() {
    setFeedback(null);
  }

  return (
    <AppScreen style={styles.screen}>
      <StatusBar style="light" />
      <FlatList
        style={styles.list}
        data={items}
        keyExtractor={(item) => item.productId}
        renderItem={({ item }) => (
          <CartItemRow
            item={item}
            canViewPrice={canViewPrices}
            onQuantityChange={(quantity) => updateQty(item.productId, quantity)}
            onRemove={() => removeItem(item.productId)}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{t('cart.title')}</Text>
            <Text style={styles.headerSubtitle}>{t('cart.subtitle', { units: summary.units })}</Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="cart-off"
            title={t('cart.emptyTitle')}
            message={t('cart.emptyMessage')}
          />
        }
        ListFooterComponent={
          items.length > 0 ? (
            <View style={[styles.bottomDock, { paddingBottom: listBottomPadding }]}>
              <View
                style={[
                  styles.bottomBar,
                  stackedBottomBar ? styles.bottomBarStacked : undefined,
                ]}>
                <View style={styles.totalBlock}>
                  <Text style={styles.totalLabel}>{t('checkout.totalSimple')}</Text>
                  {canViewPrices ? (
                    <Text style={[styles.totalValue, compactLayout ? styles.totalValueCompact : undefined]}>{formatCurrency(total)}</Text>
                  ) : (
                    <Text style={styles.pendingAmount}>{t('cart.pendingAmount')}</Text>
                  )}
                </View>
                <Pressable
                  style={({ pressed }) => [
                    styles.checkoutButton,
                    compactLayout ? styles.checkoutButtonCompact : undefined,
                    stackedBottomBar ? styles.checkoutButtonStacked : undefined,
                    !canPlaceOrder ? styles.checkoutButtonDisabled : undefined,
                    pressed && canPlaceOrder ? styles.checkoutButtonPressed : undefined,
                  ]}
                  onPress={openOrderConfirmSheet}
                  disabled={!canPlaceOrder}>
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={[styles.checkoutButtonLabel, compactLayout ? styles.checkoutButtonLabelCompact : undefined]}>
                      {canCheckout ? t('checkout.placeOrder') : t('cart.approvalRequired')}
                    </Text>
                  )}
                </Pressable>
              </View>
            </View>
          ) : null
        }
        contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      />
      {feedback?.status === 'error' ? (
        <View style={styles.feedbackOverlay}>
          <Pressable style={styles.feedbackBackdrop} onPress={closeError} />
          <View style={styles.errorCard}>
            <View style={styles.errorHeader}>
              <View style={styles.errorIconWrap}>
                <MaterialCommunityIcons name="alert-circle-outline" size={24} color="#FCA5A5" />
              </View>
              <Pressable onPress={closeError} style={styles.dismissButton}>
                <MaterialCommunityIcons name="close" size={18} color={theme.colors.textPrimary} />
              </Pressable>
            </View>
            <Text style={styles.errorTitle}>{t('checkout.orderFailedTitle')}</Text>
            <Text style={styles.errorMessage}>{feedback.message}</Text>
            <MetalButton
              style={styles.feedbackAction}
              variant="accent"
              label={t('checkout.retry')}
              onPress={() => setIsConfirmSheetVisible(true)}
            />
          </View>
        </View>
      ) : null}
      <OrderConfirmSheet
        visible={isConfirmSheetVisible}
        loading={isSubmitting}
        initialValues={defaultCheckoutDraft}
        onClose={() => setIsConfirmSheetVisible(false)}
        onConfirm={(payload) => {
          void submitOrderFromSheet(payload);
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    paddingHorizontal: 0,
    backgroundColor: 'rgba(7, 18, 38, 0.92)',
  },
  list: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.spacing.md,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.lg,
    flexGrow: 1,
  },
  header: {
    marginBottom: theme.spacing.md,
  },
  headerTitle: {
    ...theme.text.sectionTitle,
    fontSize: theme.typography.h2,
  },
  headerSubtitle: {
    ...theme.text.muted,
    marginTop: 6,
  },
  itemSeparator: {
    height: theme.spacing.sm,
  },
  bottomDock: {
    paddingTop: theme.spacing.sm,
  },
  bottomBar: {
    borderRadius: 20,
    backgroundColor: 'rgba(8, 24, 49, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(122, 176, 255, 0.28)',
    padding: theme.spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    ...theme.shadow.soft,
  },
  bottomBarStacked: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  totalBlock: {
    flex: 1,
  },
  totalLabel: {
    color: theme.colors.textSecondary,
    fontFamily: theme.typography.body,
    fontSize: 16,
    marginBottom: 4,
  },
  totalValue: {
    color: theme.colors.primaryLight,
    fontFamily: theme.typography.heading,
    fontSize: 38,
    lineHeight: 42,
  },
  totalValueCompact: {
    fontSize: 30,
    lineHeight: 34,
  },
  pendingAmount: {
    fontFamily: theme.typography.body,
    color: '#EBC560',
    marginTop: 4,
    fontSize: 12,
    maxWidth: 170,
  },
  checkoutButton: {
    minWidth: 166,
    height: 62,
    borderRadius: 16,
    backgroundColor: '#2D67EA',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(185, 215, 255, 0.45)',
  },
  checkoutButtonCompact: {
    minWidth: 142,
    height: 56,
    paddingHorizontal: theme.spacing.md,
  },
  checkoutButtonStacked: {
    width: '100%',
  },
  checkoutButtonLabel: {
    color: '#FFFFFF',
    fontFamily: theme.typography.heading,
    fontSize: 22,
    letterSpacing: 0.2,
  },
  checkoutButtonLabelCompact: {
    fontSize: 18,
  },
  checkoutButtonDisabled: {
    opacity: 0.55,
  },
  checkoutButtonPressed: {
    opacity: 0.82,
  },
  feedbackOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 50,
    elevation: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  feedbackBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(3, 11, 26, 0.75)',
  },
  errorCard: {
    width: '100%',
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(252, 165, 165, 0.38)',
    backgroundColor: 'rgba(19, 18, 30, 0.96)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    ...theme.shadow.strong,
  },
  errorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.xs,
  },
  errorIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(127, 29, 29, 0.28)',
  },
  dismissButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 26, 45, 0.8)',
  },
  errorTitle: {
    ...theme.text.sectionTitle,
    fontSize: theme.typography.bodyLg,
    color: '#FECACA',
  },
  errorMessage: {
    ...theme.text.body,
    marginTop: theme.spacing.xs,
    color: '#FEE2E2',
    lineHeight: 21,
  },
  feedbackAction: {
    marginTop: theme.spacing.lg,
    width: '100%',
  },
});
