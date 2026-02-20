import { AxiosRequestConfig } from 'axios';

import { createOrder as createOrderApi, getOrder, listOrders, BackendOrder, BackendOrderItem } from '@/src/api';
import { APP_CONFIG } from '@/src/constants/config';
import { ServiceResult } from '@/src/services/api';
import { withDelay } from '@/src/services/helpers';
import { mockOrders } from '@/src/services/mock-data';
import { CartLineItem } from '@/src/types/cart';
import { CheckoutRequest, Order, OrderStatus } from '@/src/types/order';

interface CreateOrderPayload {
  items: CartLineItem[];
  totalAmount: number;
  checkout: CheckoutRequest;
  idempotencyKey?: string;
}

interface OrdersQuery {
  page?: number;
  pageSize?: number;
  signal?: AbortSignal;
}

export interface PaginatedOrders {
  items: Order[];
  page: number;
  pageSize: number;
  total: number;
  hasNextPage: boolean;
  currentPage: number;
  lastPage: number;
}

function buildOrderNumber(existingCount: number): string {
  return `S3-${`${existingCount + 124}`.padStart(6, '0')}`;
}

function toOrderStatus(status: string): OrderStatus {
  const normalized = status.toLowerCase();
  if (normalized === 'approved' || normalized === 'paid' || normalized === 'processing') {
    return 'approved';
  }
  if (normalized === 'shipped') {
    return 'shipped';
  }
  if (normalized === 'completed' || normalized === 'delivered') {
    return 'completed';
  }
  if (normalized === 'cancelled' || normalized === 'canceled') {
    return 'cancelled';
  }
  return 'pending';
}

function toCartItem(item: BackendOrderItem): CartLineItem {
  const unitPrice = Number(item.price || 0);

  return {
    productId: String(item.product_id),
    name: item.product?.name || 'Product',
    sku: item.product?.sku || `SKU-${item.product_id}`,
    imageUrl: `https://placehold.co/300x300/png?text=${encodeURIComponent(item.product?.sku || 'SKU')}`,
    quantity: Number(item.qty || 0),
    unitLabel: 'Unit',
    selectedPrice: unitPrice,
    tierPricing: [{ minQty: 1, unitPrice }],
  };
}

function mapOrder(order: BackendOrder): Order {
  return {
    id: String(order.id),
    orderNumber: order.order_no,
    createdAt: order.created_at,
    status: toOrderStatus(order.status),
    items: Array.isArray(order.items) ? order.items.map(toCartItem) : [],
    totalAmount: Number(order.total || 0),
    currency: 'USD',
  };
}

function paginateMockOrders(orders: Order[], page: number, pageSize: number): PaginatedOrders {
  const start = (page - 1) * pageSize;
  const items = orders.slice(start, start + pageSize);
  const total = orders.length;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  return {
    items,
    page,
    pageSize,
    total,
    hasNextPage: page < lastPage,
    currentPage: page,
    lastPage,
  };
}

export async function getOrders(params: OrdersQuery = {}): Promise<ServiceResult<PaginatedOrders>> {
  const page = Math.max(params.page ?? 1, 1);
  const pageSize = Math.max(params.pageSize ?? 20, 1);

  if (APP_CONFIG.useMockApi) {
    const sorted = [...mockOrders].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    return {
      data: await withDelay(paginateMockOrders(sorted, page, pageSize)),
      isMock: true,
    };
  }

  const config: AxiosRequestConfig = {};
  if (params.signal) {
    config.signal = params.signal;
  }

  const response = await listOrders(
    {
      page,
      per_page: pageSize,
    },
    config,
  );

  const items = response.items.map(mapOrder);
  const pagination = response.meta?.pagination;
  const currentPage = pagination?.current_page ?? page;
  const lastPage = pagination?.last_page ?? Math.max(1, Math.ceil((pagination?.total ?? items.length) / pageSize));
  const total = pagination?.total ?? items.length;

  return {
    data: {
      items,
      page: currentPage,
      pageSize: pagination?.per_page ?? pageSize,
      total,
      hasNextPage: currentPage < lastPage,
      currentPage,
      lastPage,
    },
    isMock: false,
  };
}

export async function getOrderById(orderId: string, signal?: AbortSignal): Promise<ServiceResult<Order | null>> {
  if (APP_CONFIG.useMockApi) {
    const item = mockOrders.find((order) => order.id === orderId) ?? null;
    return {
      data: await withDelay(item),
      isMock: true,
    };
  }

  const order = await getOrder(orderId, signal ? { signal } : undefined);

  return {
    data: order ? mapOrder(order) : null,
    isMock: false,
  };
}

export async function createOrder(payload: CreateOrderPayload): Promise<ServiceResult<Order>> {
  if (APP_CONFIG.useMockApi) {
    const order: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: buildOrderNumber(mockOrders.length + 1),
      createdAt: new Date().toISOString(),
      status: 'pending',
      items: payload.items,
      totalAmount: payload.totalAmount,
      currency: 'USD',
    };

    return {
      data: await withDelay(order, 750),
      isMock: true,
    };
  }

  const idempotencyKey =
    payload.idempotencyKey?.trim() || `super3000-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const contactSnapshot = {
    phone: payload.checkout.phone,
    whatsapp: payload.checkout.whatsapp,
    email: payload.checkout.email,
    address: payload.checkout.address,
    notes: payload.checkout.notes,
  };

  const order = await createOrderApi({
    items: payload.items.map((item) => ({
      productId: Number(item.productId),
      quantity: item.quantity,
      product_id: Number(item.productId),
      qty: item.quantity,
    })),
    ...contactSnapshot,
    checkout: contactSnapshot,
  }, {
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
  });

  return {
    data: mapOrder(order),
    isMock: false,
  };
}
