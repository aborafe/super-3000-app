import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { AddToCartPayload, CartLineItem, CartSummary } from '@/src/types/cart';
import { getTierPriceForQuantity } from '@/src/utils/pricing';

interface CartState {
  items: CartLineItem[];
  checkoutDraftId: string | null;
  addItem: ({ product, quantity }: AddToCartPayload) => void;
  updateQty: (productId: string, quantity: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  ensureCheckoutDraftId: () => string;
  getSummary: () => CartSummary;
}

function createCheckoutDraftId(): string {
  return `draft_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function buildLineItem(payload: AddToCartPayload): CartLineItem {
  const quantity = Math.max(payload.quantity ?? 1, 1);
  const unitPrice = getTierPriceForQuantity(payload.product.tierPricing, quantity);

  return {
    productId: payload.product.id,
    name: payload.product.name,
    sku: payload.product.sku,
    imageUrl: payload.product.imageUrl,
    quantity,
    unitLabel: payload.product.unitLabel,
    selectedPrice: unitPrice,
    tierPricing: payload.product.tierPricing,
  };
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      checkoutDraftId: null,
      addItem(payload) {
        const incoming = buildLineItem(payload);

        set((state) => {
          const existingIndex = state.items.findIndex((item) => item.productId === incoming.productId);
          const checkoutDraftId = state.checkoutDraftId ?? createCheckoutDraftId();

          if (existingIndex === -1) {
            return {
              items: [...state.items, incoming],
              checkoutDraftId,
            };
          }

          const nextItems = [...state.items];
          const existing = nextItems[existingIndex];
          const quantity = existing.quantity + incoming.quantity;

          nextItems[existingIndex] = {
            ...existing,
            quantity,
            selectedPrice: getTierPriceForQuantity(existing.tierPricing, quantity),
          };

          return {
            items: nextItems,
            checkoutDraftId,
          };
        });
      },
      updateQty(productId, quantity) {
        if (quantity <= 0) {
          get().removeItem(productId);
          return;
        }

        set((state) => ({
          items: state.items.map((item) =>
            item.productId === productId
              ? {
                  ...item,
                  quantity,
                  selectedPrice: getTierPriceForQuantity(item.tierPricing, quantity),
                }
              : item,
          ),
        }));
      },
      updateQuantity(productId, quantity) {
        get().updateQty(productId, quantity);
      },
      removeItem(productId) {
        set((state) => {
          const nextItems = state.items.filter((item) => item.productId !== productId);
          return {
            items: nextItems,
            checkoutDraftId: nextItems.length > 0 ? state.checkoutDraftId : null,
          };
        });
      },
      clearCart() {
        set({
          items: [],
          checkoutDraftId: null,
        });
      },
      ensureCheckoutDraftId() {
        const existing = get().checkoutDraftId;
        if (existing) {
          return existing;
        }

        const next = createCheckoutDraftId();
        set({
          checkoutDraftId: next,
        });
        return next;
      },
      getSummary() {
        const items = get().items;

        return items.reduce<CartSummary>(
          (summary, item) => ({
            subtotal: summary.subtotal + item.quantity * item.selectedPrice,
            totalItems: summary.totalItems + item.quantity,
          }),
          {
            subtotal: 0,
            totalItems: 0,
          },
        );
      },
    }),
    {
      name: 'super3000-cart',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
