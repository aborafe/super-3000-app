import { AxiosRequestConfig } from 'axios';

import {
  createOrder as createOrderApi,
  getOrder,
  listOrders,
  BackendOrder,
  BackendOrderItem,
  BackendOrderPayment,
} from '@/src/api';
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

function toNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toText(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : undefined;
}

function parseInvoiceAdjustments(value: unknown): { discount: number; deliveryFee: number } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {
      discount: 0,
      deliveryFee: 0,
    };
  }

  const record = value as Record<string, unknown>;
  return {
    discount: Math.max(0, toNumber(record.discount)),
    deliveryFee: Math.max(0, toNumber(record.delivery_fee ?? record.deliveryFee)),
  };
}

function toCartItem(item: BackendOrderItem): CartLineItem {
  const unitPrice = toNumber(item.price);
  const imageUrl =
    toText(item.product?.cover_image_url) ||
    `https://placehold.co/300x300/png?text=${encodeURIComponent(item.product?.sku || 'SKU')}`;
  const unitLabel = toText(item.product?.unit_label) || 'Unit';

  return {
    productId: String(item.product_id),
    name: item.product?.name || 'Product',
    sku: item.product?.sku || `SKU-${item.product_id}`,
    imageUrl,
    quantity: toNumber(item.qty),
    unitLabel,
    selectedPrice: unitPrice,
    tierPricing: [{ minQty: 1, unitPrice }],
  };
}

function mapPayment(payment: BackendOrderPayment) {
  return {
    id: String(payment.id),
    amount: toNumber(payment.amount),
    method: toText(payment.method),
    status: toText(payment.status),
    paidAt: payment.paid_at || null,
  };
}

function mapOrder(order: BackendOrder): Order {
  const mappedItems = Array.isArray(order.items) ? order.items.map(toCartItem) : [];
  const adjustments = parseInvoiceAdjustments(order.invoice_adjustments);
  const subtotal = toNumber(order.financials?.subtotal ?? order.subtotal ?? order.total);
  const total = toNumber(order.financials?.total ?? order.total_with_adjustments ?? order.total);
  const adjustmentsTotal = toNumber(
    order.financials?.adjustments_total ?? order.adjustments_total ?? total - subtotal,
  );
  const paidAmount = toNumber(order.financials?.paid_amount ?? order.paid_amount);
  const dueAmount = toNumber(order.financials?.due_amount ?? order.due_amount ?? total - paidAmount);

  return {
    id: String(order.id),
    orderNumber: order.order_no,
    createdAt: order.created_at || new Date().toISOString(),
    status: toOrderStatus(order.status),
    items: mappedItems,
    totalAmount: total,
    currency: toText(order.currency) || 'USD',
    invoice: {
      subtotal,
      adjustmentsTotal,
      total,
      paidAmount,
      dueAmount,
      discount: adjustments.discount,
      deliveryFee: adjustments.deliveryFee,
    },
    payments: Array.isArray(order.payments) ? order.payments.map(mapPayment) : [],
    contact: {
      name: toText(order.contact_snapshot?.name) || toText(order.customer_name),
      email: toText(order.contact_snapshot?.email) || toText(order.customer_email),
      phone: toText(order.contact_snapshot?.phone) || toText(order.customer_phone),
      city: toText(order.contact_snapshot?.city) || toText(order.customer_city),
      whatsapp: toText(order.contact_snapshot?.whatsapp) || toText(order.customer_whatsapp),
      address:
        toText(order.contact_snapshot?.address) ||
        toText(order.customer_address) ||
        toText(order.shipping_address?.address_line_1),
      notes: toText(order.contact_snapshot?.notes) || toText(order.customer_notes),
    },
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
      invoice: {
        subtotal: payload.totalAmount,
        adjustmentsTotal: 0,
        total: payload.totalAmount,
        paidAmount: 0,
        dueAmount: payload.totalAmount,
        discount: 0,
        deliveryFee: 0,
      },
      payments: [],
      contact: {
        name: payload.checkout.name,
        phone: payload.checkout.phone,
        whatsapp: payload.checkout.whatsapp,
        email: payload.checkout.email,
        city: payload.checkout.city,
        address: payload.checkout.shippingAddress || payload.checkout.address,
        notes: payload.checkout.notes,
      },
    };

    return {
      data: await withDelay(order, 750),
      isMock: true,
    };
  }

  const idempotencyKey =
    payload.idempotencyKey?.trim() || `super3000-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const contactSnapshot = {
    name: payload.checkout.name,
    phone: payload.checkout.phone,
    whatsapp: payload.checkout.whatsapp,
    email: payload.checkout.email,
    city: payload.checkout.city,
    address: payload.checkout.shippingAddress || payload.checkout.address,
    notes: payload.checkout.notes,
    shippingAddress: payload.checkout.shippingAddress || payload.checkout.address,
    billingAddress: payload.checkout.billingAddress || payload.checkout.shippingAddress || payload.checkout.address,
    billing_payment_method: payload.checkout.billingPaymentMethod,
  };
  const shippingAddress = {
    address_line_1: payload.checkout.shippingAddress || payload.checkout.address,
    city: payload.checkout.city,
  };
  const billingAddress = {
    address_line_1: payload.checkout.billingAddress || payload.checkout.shippingAddress || payload.checkout.address,
    city: payload.checkout.city,
  };

  const order = await createOrderApi({
    items: payload.items.map((item) => ({
      productId: Number(item.productId),
      quantity: item.quantity,
      product_id: Number(item.productId),
      qty: item.quantity,
    })),
    ...contactSnapshot,
    shipping_address: shippingAddress,
    billing_address: billingAddress,
    billing_payment_method: payload.checkout.billingPaymentMethod,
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
