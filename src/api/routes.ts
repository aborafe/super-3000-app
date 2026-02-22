type RouteId = string | number;

export const API_ROUTES = {
  auth: {
    register: '/auth/register',
    login: '/auth/login',
    logout: '/auth/logout',
    me: '/me',
    documents: '/auth/documents',
    pushToken: '/auth/push-token',
  },
  categories: {
    list: '/categories',
  },
  products: {
    list: '/products',
    details: (productId: RouteId) => `/products/${productId}`,
  },
  orders: {
    list: '/orders',
    create: '/orders',
    details: (orderId: RouteId) => `/orders/${orderId}`,
  },
  notifications: {
    list: '/notifications',
    unreadCount: '/notifications/unread-count',
    read: (notificationId: RouteId) => `/notifications/${notificationId}/read`,
    readAll: '/notifications/read-all',
  },
} as const;
