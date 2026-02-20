import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { Product } from '@/src/types/product';

interface FavoritesState {
  favoriteIds: string[];
  favoritesById: Record<string, Product>;
  toggleFavorite: (product: Product) => void;
  addFavorite: (product: Product) => void;
  removeFavorite: (productId: string) => void;
  isFavorite: (productId: string) => boolean;
  clearFavorites: () => void;
}

function moveToFront(ids: string[], productId: string): string[] {
  const next = ids.filter((id) => id !== productId);
  next.unshift(productId);
  return next;
}

export const useFavoritesStore = create<FavoritesState>()(
  persist(
    (set, get) => ({
      favoriteIds: [],
      favoritesById: {},
      toggleFavorite(product) {
        if (get().favoriteIds.includes(product.id)) {
          get().removeFavorite(product.id);
          return;
        }

        get().addFavorite(product);
      },
      addFavorite(product) {
        set((state) => ({
          favoriteIds: moveToFront(state.favoriteIds, product.id),
          favoritesById: {
            ...state.favoritesById,
            [product.id]: product,
          },
        }));
      },
      removeFavorite(productId) {
        set((state) => {
          const { [productId]: _removed, ...rest } = state.favoritesById;
          return {
            favoriteIds: state.favoriteIds.filter((id) => id !== productId),
            favoritesById: rest,
          };
        });
      },
      isFavorite(productId) {
        return get().favoriteIds.includes(productId);
      },
      clearFavorites() {
        set({
          favoriteIds: [],
          favoritesById: {},
        });
      },
    }),
    {
      name: 'super3000-favorites',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        favoriteIds: state.favoriteIds,
        favoritesById: state.favoritesById,
      }),
    },
  ),
);
