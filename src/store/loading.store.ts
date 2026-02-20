import { create } from 'zustand';

interface LoadingStoreState {
  pendingCount: number;
  isGlobalLoading: boolean;
  increment: () => void;
  decrement: () => void;
  reset: () => void;
}

export const useLoadingStore = create<LoadingStoreState>((set) => ({
  pendingCount: 0,
  isGlobalLoading: false,
  increment() {
    set((state) => {
      const next = state.pendingCount + 1;
      return {
        pendingCount: next,
        isGlobalLoading: next > 0,
      };
    });
  },
  decrement() {
    set((state) => {
      const next = Math.max(0, state.pendingCount - 1);
      return {
        pendingCount: next,
        isGlobalLoading: next > 0,
      };
    });
  },
  reset() {
    set({
      pendingCount: 0,
      isGlobalLoading: false,
    });
  },
}));
