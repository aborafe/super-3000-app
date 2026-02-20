import { Order } from '@/src/types/order';
import { Product, ProductCategory } from '@/src/types/product';

export const mockCategories: ProductCategory[] = [
  { id: 'brake-fluid', name: 'Brake Fluid', icon: 'oil', accentColor: '#F5B400' },
  { id: 'pads', name: 'Brake Pads', icon: 'car-brake-alert', accentColor: '#4FA3F7' },
  { id: 'filters', name: 'Filters', icon: 'air-filter', accentColor: '#1E5BB8' },
  { id: 'lubricants', name: 'Lubricants', icon: 'oil-level', accentColor: '#0B3D91' },
  { id: 'battery', name: 'Battery Care', icon: 'car-battery', accentColor: '#4FA3F7' },
  { id: 'tools', name: 'Workshop Tools', icon: 'tools', accentColor: '#1E5BB8' },
];

export const mockProducts: Product[] = [
  {
    id: 'p-1001',
    name: 'DOT 4 Brake Oil Pro',
    brand: 'Super 3000',
    sku: 'S3-DOT4-1L',
    description:
      'High-boiling synthetic brake fluid for heavy-duty fleet operations with low moisture absorption.',
    categoryId: 'brake-fluid',
    imageUrl:
      'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=1200&q=80',
    unitLabel: '1L Bottle',
    stock: 438,
    featured: true,
    bestSeller: true,
    basePrice: 14.25,
    tierPricing: [
      { minQty: 1, unitPrice: 14.25 },
      { minQty: 24, unitPrice: 13.2 },
      { minQty: 120, unitPrice: 12.55 },
      { minQty: 480, unitPrice: 11.95 },
    ],
  },
  {
    id: 'p-1002',
    name: 'DOT 3 Fleet Brake Fluid',
    brand: 'Super 3000',
    sku: 'S3-DOT3-500',
    description:
      'OEM-grade DOT 3 fluid for passenger vehicles and distribution garages requiring stable viscosity.',
    categoryId: 'brake-fluid',
    imageUrl:
      'https://images.unsplash.com/photo-1600661653561-629509216228?auto=format&fit=crop&w=1200&q=80',
    unitLabel: '500ml Bottle',
    stock: 630,
    featured: true,
    bestSeller: false,
    basePrice: 8.6,
    tierPricing: [
      { minQty: 1, unitPrice: 8.6 },
      { minQty: 36, unitPrice: 8.1 },
      { minQty: 180, unitPrice: 7.7 },
      { minQty: 720, unitPrice: 7.25 },
    ],
  },
  {
    id: 'p-1003',
    name: 'Ceramic Brake Pad Set - Front',
    brand: 'TorqueForge',
    sku: 'TF-PAD-FR-889',
    description:
      'Low-dust ceramic pads engineered for urban delivery fleets with reduced brake noise.',
    categoryId: 'pads',
    imageUrl:
      'https://images.unsplash.com/photo-1635767798638-3e25273a8236?auto=format&fit=crop&w=1200&q=80',
    unitLabel: 'Set',
    stock: 210,
    featured: false,
    bestSeller: true,
    basePrice: 39.5,
    tierPricing: [
      { minQty: 1, unitPrice: 39.5 },
      { minQty: 10, unitPrice: 37.75 },
      { minQty: 50, unitPrice: 35.4 },
      { minQty: 150, unitPrice: 33.9 },
    ],
  },
  {
    id: 'p-1004',
    name: 'Heavy-Duty Brake Pad Set - Rear',
    brand: 'TorqueForge',
    sku: 'TF-PAD-RR-413',
    description:
      'High-friction rear pad set for light commercial vans and workshop replacement programs.',
    categoryId: 'pads',
    imageUrl:
      'https://images.unsplash.com/photo-1542144582-1ba00456b5e3?auto=format&fit=crop&w=1200&q=80',
    unitLabel: 'Set',
    stock: 178,
    featured: false,
    bestSeller: true,
    basePrice: 33.3,
    tierPricing: [
      { minQty: 1, unitPrice: 33.3 },
      { minQty: 12, unitPrice: 31.95 },
      { minQty: 60, unitPrice: 29.8 },
      { minQty: 180, unitPrice: 28.2 },
    ],
  },
  {
    id: 'p-1005',
    name: 'Synthetic Engine Oil 5W-30',
    brand: 'BlueTorque',
    sku: 'BT-5W30-4L',
    description:
      'Long-life synthetic engine oil designed for high-mileage fleet and workshop service intervals.',
    categoryId: 'lubricants',
    imageUrl:
      'https://images.unsplash.com/photo-1581093806997-124204d9fa9d?auto=format&fit=crop&w=1200&q=80',
    unitLabel: '4L Can',
    stock: 350,
    featured: true,
    bestSeller: true,
    basePrice: 24.9,
    tierPricing: [
      { minQty: 1, unitPrice: 24.9 },
      { minQty: 12, unitPrice: 23.6 },
      { minQty: 60, unitPrice: 22.1 },
      { minQty: 240, unitPrice: 20.95 },
    ],
  },
  {
    id: 'p-1006',
    name: 'Hydraulic Steering Fluid',
    brand: 'BlueTorque',
    sku: 'BT-HSF-1L',
    description:
      'Stable anti-foam hydraulic fluid for steering systems in temperature-variable environments.',
    categoryId: 'lubricants',
    imageUrl:
      'https://images.unsplash.com/photo-1613214150384-8f8f76e7f1f0?auto=format&fit=crop&w=1200&q=80',
    unitLabel: '1L Bottle',
    stock: 420,
    featured: false,
    bestSeller: false,
    basePrice: 13.1,
    tierPricing: [
      { minQty: 1, unitPrice: 13.1 },
      { minQty: 24, unitPrice: 12.2 },
      { minQty: 120, unitPrice: 11.45 },
      { minQty: 360, unitPrice: 10.9 },
    ],
  },
  {
    id: 'p-1007',
    name: 'Air Filter Premium Mesh',
    brand: 'GridLine',
    sku: 'GL-AF-2201',
    description:
      'Multi-layer mesh filter with long replacement cycle for regional transport vehicles.',
    categoryId: 'filters',
    imageUrl:
      'https://images.unsplash.com/photo-1608354580875-30bd4168b351?auto=format&fit=crop&w=1200&q=80',
    unitLabel: 'Piece',
    stock: 525,
    featured: true,
    bestSeller: false,
    basePrice: 9.8,
    tierPricing: [
      { minQty: 1, unitPrice: 9.8 },
      { minQty: 25, unitPrice: 9.05 },
      { minQty: 100, unitPrice: 8.55 },
      { minQty: 400, unitPrice: 7.9 },
    ],
  },
  {
    id: 'p-1008',
    name: 'Fuel Filter Heavy Cycle',
    brand: 'GridLine',
    sku: 'GL-FF-9980',
    description:
      'High-capacity fuel filter to reduce injector wear in mixed city and highway routes.',
    categoryId: 'filters',
    imageUrl:
      'https://images.unsplash.com/photo-1631889993959-41b4e9c2a8f5?auto=format&fit=crop&w=1200&q=80',
    unitLabel: 'Piece',
    stock: 288,
    featured: false,
    bestSeller: true,
    basePrice: 16.7,
    tierPricing: [
      { minQty: 1, unitPrice: 16.7 },
      { minQty: 20, unitPrice: 15.9 },
      { minQty: 80, unitPrice: 15.1 },
      { minQty: 300, unitPrice: 14.45 },
    ],
  },
  {
    id: 'p-1009',
    name: 'Battery Terminal Protection Spray',
    brand: 'VoltGuard',
    sku: 'VG-BTP-450',
    description:
      'Corrosion-resistant spray for battery terminals in humid and high-vibration conditions.',
    categoryId: 'battery',
    imageUrl:
      'https://images.unsplash.com/photo-1567696153798-9111f9cd3d0d?auto=format&fit=crop&w=1200&q=80',
    unitLabel: '450ml Can',
    stock: 312,
    featured: false,
    bestSeller: false,
    basePrice: 11.45,
    tierPricing: [
      { minQty: 1, unitPrice: 11.45 },
      { minQty: 30, unitPrice: 10.9 },
      { minQty: 120, unitPrice: 10.2 },
      { minQty: 420, unitPrice: 9.7 },
    ],
  },
  {
    id: 'p-1010',
    name: 'Digital Torque Wrench Set',
    brand: 'ProMechanic',
    sku: 'PM-TQW-01',
    description:
      'Precision workshop torque wrench with digital calibration memory for repeated service jobs.',
    categoryId: 'tools',
    imageUrl:
      'https://images.unsplash.com/photo-1580906853203-f82f1c53f6d1?auto=format&fit=crop&w=1200&q=80',
    unitLabel: 'Kit',
    stock: 74,
    featured: true,
    bestSeller: false,
    basePrice: 129.9,
    tierPricing: [
      { minQty: 1, unitPrice: 129.9 },
      { minQty: 6, unitPrice: 121.4 },
      { minQty: 24, unitPrice: 114.5 },
      { minQty: 60, unitPrice: 108.7 },
    ],
  },
];

export const mockOrders: Order[] = [
  {
    id: 'ord-2026-001',
    orderNumber: 'S3-000124',
    createdAt: '2026-02-05T10:20:00.000Z',
    status: 'shipped',
    currency: 'USD',
    totalAmount: 694.2,
    items: [
      {
        productId: 'p-1001',
        name: 'DOT 4 Brake Oil Pro',
        sku: 'S3-DOT4-1L',
        imageUrl: mockProducts[0].imageUrl,
        quantity: 48,
        unitLabel: '1L Bottle',
        selectedPrice: 13.2,
        tierPricing: mockProducts[0].tierPricing,
      },
      {
        productId: 'p-1007',
        name: 'Air Filter Premium Mesh',
        sku: 'GL-AF-2201',
        imageUrl: mockProducts[6].imageUrl,
        quantity: 8,
        unitLabel: 'Piece',
        selectedPrice: 9.8,
        tierPricing: mockProducts[6].tierPricing,
      },
    ],
  },
  {
    id: 'ord-2026-002',
    orderNumber: 'S3-000126',
    createdAt: '2026-02-10T14:42:00.000Z',
    status: 'approved',
    currency: 'USD',
    totalAmount: 1732.4,
    items: [
      {
        productId: 'p-1005',
        name: 'Synthetic Engine Oil 5W-30',
        sku: 'BT-5W30-4L',
        imageUrl: mockProducts[4].imageUrl,
        quantity: 60,
        unitLabel: '4L Can',
        selectedPrice: 22.1,
        tierPricing: mockProducts[4].tierPricing,
      },
      {
        productId: 'p-1008',
        name: 'Fuel Filter Heavy Cycle',
        sku: 'GL-FF-9980',
        imageUrl: mockProducts[7].imageUrl,
        quantity: 25,
        unitLabel: 'Piece',
        selectedPrice: 15.9,
        tierPricing: mockProducts[7].tierPricing,
      },
    ],
  },
];
