import { Customer } from './customer';
import { Address } from './address';

export enum OrderStatus {
  PENDING = 'PENDING',
  PAID = 'PAID',
  FULFILLED = 'FULFILLED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED',
}

export interface OrderItem {
  id: string;
  productId: string;
  variantId?: string;
  title: string;
  variantTitle?: string;
  sku?: string;
  quantity: number;
  price: number;
  compareAtPrice?: number;
  linePrice: number;
  image?: string;
  requiresShipping?: boolean;
  taxable?: boolean;
  fulfillmentStatus?: string;
  discountAllocations?: any[];
  properties?: Array<{ name: string; value: string }>;
}

export interface Order {
  id: string;
  shopifyOrderId: string;
  orderNumber: string;
  email: string;
  phone?: string;
  customerId: string;
  customer?: Customer;
  status: OrderStatus;
  financialStatus?: string;
  fulfillmentStatus?: string;
  totalPrice: number;
  subtotalPrice: number;
  totalTax: number;
  totalDiscounts: number;
  totalShippingPrice: number;
  currency: string;
  shippingAddress?: Address;
  billingAddress?: Address;
  items: OrderItem[];
  note?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
  shopifyCreatedAt: string;
  shopifyUpdatedAt: string;
  processedAt: string;
  cancelledAt?: string;
  closedAt?: string;
  tenantId: string;
}

export interface OrderListResponse {
  items: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface OrderFilterParams {
  page?: number;
  limit?: number;
  status?: OrderStatus;
  customerId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  startDate?: string;
  endDate?: string;
}
