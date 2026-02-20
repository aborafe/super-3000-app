import { create } from 'zustand';

export type ToastTone = 'success' | 'error' | 'info';

export interface ToastInput {
  title: string;
  message?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastState {
  activeToast: (ToastInput & { id: number; tone: ToastTone }) | null;
  showToast: (toast: ToastInput) => void;
  hideToast: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  activeToast: null,
  showToast(toast) {
    set({
      activeToast: {
        id: Date.now() + Math.random(),
        title: toast.title,
        message: toast.message,
        tone: toast.tone ?? 'info',
        durationMs: toast.durationMs,
      },
    });
  },
  hideToast() {
    set({ activeToast: null });
  },
}));
