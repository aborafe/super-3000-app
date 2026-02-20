import { create } from 'zustand';

import { createOrder, getOrderById as getOrderByIdService, getOrders } from '@/src/services/orders';
import { CartLineItem } from '@/src/types/cart';
import { CheckoutRequest, Order } from '@/src/types/order';
import { normalizeApiError } from '@/src/utils/api-error';

const ORDERS_PAGE_SIZE = 20;

interface PlaceOrderPayload {
  items: CartLineItem[];
  totalAmount: number;
  checkout: CheckoutRequest;
  idempotencyKey?: string;
}

interface OrdersMetaState {
  currentPage: number;
  lastPage: number;
  total: number;
  perPage: number;
}

interface LoadOrdersOptions {
  refresh?: boolean;
  append?: boolean;
  signal?: AbortSignal;
  silent?: boolean;
}

interface OrdersState {
  orders: Order[];
  ordersById: Record<string, Order>;
  isMockData: boolean;
  isLoading: boolean;
  isPaging: boolean;
  isRefreshing: boolean;
  isSubmitting: boolean;
  hasNextPage: boolean;
  page: number;
  meta: OrdersMetaState | null;
  errorMessage: string | null;
  loadOrders: (options?: boolean | LoadOrdersOptions) => Promise<void>;
  loadMoreOrders: () => Promise<void>;
  getOrderById: (orderId: string, signal?: AbortSignal, forceRefresh?: boolean) => Promise<Order | null>;
  placeOrder: (payload: PlaceOrderPayload) => Promise<Order | null>;
}

function toOrdersMap(items: Order[]): Record<string, Order> {
  return items.reduce<Record<string, Order>>((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {});
}

function mergeUniqueOrders(existing: Order[], incoming: Order[]): Order[] {
  const map = new Map<string, Order>();
  existing.forEach((item) => map.set(item.id, item));
  incoming.forEach((item) => map.set(item.id, item));
  return Array.from(map.values());
}

function upsertSingleOrder(items: Order[], incoming: Order): Order[] {
  let found = false;
  const next = items.map((item) => {
    if (item.id !== incoming.id) {
      return item;
    }
    found = true;
    return incoming;
  });

  return found ? next : [incoming, ...items];
}

export const useOrdersStore = create<OrdersState>()((set, get) => ({
  orders: [],
  ordersById: {},
  isMockData: false,
  isLoading: false,
  isPaging: false,
  isRefreshing: false,
  isSubmitting: false,
  hasNextPage: false,
  page: 1,
  meta: null,
  errorMessage: null,
  async loadOrders(options = false) {
    const parsedOptions = typeof options === 'boolean' ? { refresh: options } : options;
    const refresh = Boolean(parsedOptions.refresh);
    const append = Boolean(parsedOptions.append);
    const signal = parsedOptions.signal;
    const silent = Boolean(parsedOptions.silent);

    const currentState = get();
    const targetPage = append ? currentState.page + 1 : 1;

    if (append && (!currentState.hasNextPage || currentState.isPaging)) {
      return;
    }
    if (!append && currentState.isLoading && !refresh) {
      return;
    }

    if (!silent) {
      if (append) {
        set({
          isPaging: true,
          errorMessage: null,
        });
      } else {
        set({
          isLoading: !refresh,
          isRefreshing: refresh,
          errorMessage: null,
        });
      }
    }

    try {
      const response = await getOrders({
        page: targetPage,
        pageSize: ORDERS_PAGE_SIZE,
        signal,
      });

      const mergedOrders = append ? mergeUniqueOrders(get().orders, response.data.items) : response.data.items;

      set({
        orders: mergedOrders,
        ordersById: toOrdersMap(mergedOrders),
        isMockData: response.isMock,
        isLoading: silent ? get().isLoading : false,
        isRefreshing: silent ? get().isRefreshing : false,
        isPaging: silent ? get().isPaging : false,
        hasNextPage: response.data.hasNextPage,
        page: response.data.currentPage,
        meta: {
          currentPage: response.data.currentPage,
          lastPage: response.data.lastPage,
          total: response.data.total,
          perPage: response.data.pageSize,
        },
      });
    } catch (error) {
      const normalized = normalizeApiError(error, 'Unable to load orders right now.');
      if (!silent) {
        set({
          isLoading: false,
          isRefreshing: false,
          isPaging: false,
          errorMessage: normalized.message,
        });
      }
    }
  },
  async loadMoreOrders() {
    await get().loadOrders({ append: true });
  },
  async getOrderById(orderId, signal, forceRefresh = false) {
    const cached = get().ordersById[orderId];
    if (cached && !forceRefresh) {
      return cached;
    }

    try {
      const response = await getOrderByIdService(orderId, signal);
      if (response.data) {
        set((state) => {
          const order = response.data!;
          return {
            orders: upsertSingleOrder(state.orders, order),
            ordersById: {
              ...state.ordersById,
              [order.id]: order,
            },
          };
        });
      }
      return response.data;
    } catch (error) {
      if (cached) {
        return cached;
      }
      const normalized = normalizeApiError(error, 'Unable to load order details.');
      set({ errorMessage: normalized.message });
      return null;
    }
  },
  async placeOrder(payload) {
    set({
      isSubmitting: true,
      errorMessage: null,
    });

    try {
      const response = await createOrder(payload);
      set((state) => {
        const nextOrders = [response.data, ...state.orders];
        return {
          orders: nextOrders,
          ordersById: {
            ...state.ordersById,
            [response.data.id]: response.data,
          },
          isMockData: response.isMock,
          isSubmitting: false,
        };
      });
      return response.data;
    } catch (error) {
      const normalized = normalizeApiError(error, 'Order placement failed. Please retry.');
      set({
        isSubmitting: false,
        errorMessage: normalized.isConflict ? 'المخزون غير كافي' : normalized.message,
      });
      return null;
    }
  },
}));
