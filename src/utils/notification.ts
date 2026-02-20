import { OrderStatus } from '@/src/types/order';

export function toStringValue(value: unknown): string | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }

  if (typeof value === 'number') {
    return String(value);
  }

  return undefined;
}

export function toRecord(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return undefined;
  }

  return value as Record<string, unknown>;
}

export function pickString(data: Record<string, unknown> | undefined, keys: string[]): string | undefined {
  if (!data) {
    return undefined;
  }

  for (const key of keys) {
    const value = toStringValue(data[key]);
    if (value) {
      return value;
    }
  }

  return undefined;
}

export function toOrderStatus(value: unknown): OrderStatus | undefined {
  const raw = toStringValue(value)?.toLowerCase();
  if (!raw) {
    return undefined;
  }

  if (raw === 'pending') {
    return 'pending';
  }

  if (raw === 'approved' || raw === 'processing' || raw === 'paid') {
    return 'approved';
  }

  if (raw === 'shipped') {
    return 'shipped';
  }

  if (raw === 'completed' || raw === 'delivered') {
    return 'completed';
  }

  if (raw === 'cancelled' || raw === 'canceled') {
    return 'cancelled';
  }

  return undefined;
}

export function parseOrderIdFromNotificationData(data?: Record<string, unknown>): string | undefined {
  const direct = pickString(data, ['order_id', 'orderId']);
  if (direct) {
    return direct;
  }

  const nestedOrder = data?.order;
  if (nestedOrder && typeof nestedOrder === 'object') {
    const nested = nestedOrder as Record<string, unknown>;
    return pickString(nested, ['id', 'order_id', 'orderId']);
  }

  return undefined;
}

export function parseRouteFromNotificationData(data?: Record<string, unknown>): string | undefined {
  const raw = pickString(data, ['route', 'pathname', 'path', 'screen']);
  if (!raw) {
    return undefined;
  }

  if (raw.startsWith('/')) {
    const collapsed = raw.replace(/\/+/g, '/');
    if (collapsed === '/' || collapsed === '/home' || collapsed === '/index') {
      return '/(tabs)';
    }
    if (collapsed === '/orders') {
      return '/(tabs)/orders';
    }
    if (collapsed === '/cart') {
      return '/(tabs)/cart';
    }
    if (collapsed === '/categories') {
      return '/(tabs)/categories';
    }
    if (collapsed === '/profile') {
      return '/(tabs)/profile';
    }
    if (collapsed === '/notifications') {
      return '/(tabs)/notifications';
    }
    if (collapsed === '/(tabs)/index') {
      return '/(tabs)';
    }
    if (
      collapsed.startsWith('/order/') ||
      collapsed.startsWith('/product/') ||
      collapsed.startsWith('/category/') ||
      collapsed.startsWith('/(tabs)/') ||
      collapsed.startsWith('/auth/')
    ) {
      return collapsed;
    }

    return undefined;
  }

  const normalized = raw.toLowerCase();
  if (normalized === 'home' || normalized === 'index') {
    return '/(tabs)';
  }
  if (normalized === 'orders') {
    return '/(tabs)/orders';
  }
  if (normalized === 'cart') {
    return '/(tabs)/cart';
  }
  if (normalized === 'categories') {
    return '/(tabs)/categories';
  }
  if (normalized === 'profile') {
    return '/(tabs)/profile';
  }
  if (normalized === 'notifications') {
    return '/(tabs)/notifications';
  }

  return undefined;
}

export function safeIsoDate(value: string | undefined): string {
  if (!value) {
    return new Date().toISOString();
  }

  return Number.isNaN(new Date(value).getTime()) ? new Date().toISOString() : value;
}
