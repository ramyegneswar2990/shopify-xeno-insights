// Import types
import { Address } from './address';

export type { Address };

// User and Authentication Types
export interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: 'admin' | 'user';
  tenantId: string;
  tenant: Tenant;
}

export interface Tenant {
  id: string;
  name: string;
  shopifyStoreName: string;
  shopifyDomain: string;
  isActive: boolean;
  plan: 'free' | 'pro' | 'enterprise';
  _count?: {
    users: number;
    customers: number;
    products: number;
    orders: number;
  };
}

export interface AuthResponse {
  message: string;
  user: User;
  accessToken: string;
  refreshToken: string;
}

// Dashboard Data Types
export interface DashboardOverview {
  totalCustomers: number;
  totalProducts: number;
  totalOrders: number;
  totalRevenue: number;
  monthlyOrders: number;
  weeklyOrders: number;
}

export interface Customer {
  id: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  totalSpent: number;
  ordersCount: number;
  createdAt: string;
}

export interface Order {
  id: string;
  shopifyOrderId: string;
  orderNumber?: string;
  email?: string;
  totalPrice: number;
  financialStatus?: string;
  createdAt: string;
  customer?: {
    firstName?: string;
    lastName?: string;
  };
  orderItems: OrderItem[];
}

export interface OrderItem {
  id: string;
  title: string;
  quantity: number;
  price: number;
}

// Chart Data Types
export interface ChartDataPoint {
  date: string;
  orders: number;
  revenue: number;
}

export interface RevenueAnalytics {
  currentPeriod: {
    revenue: number;
    orders: number;
    averageOrderValue: number;
  };
  previousPeriod: {
    revenue: number;
    orders: number;
    averageOrderValue: number;
  };
  trends: {
    revenueChange: number;
    orderChange: number;
  };
  period: string;
}

// API Response Types
export interface PaginatedResponse<T> {
  data?: T[];
  pagination: {
    currentPage: number;
    totalPages: number;
    hasMore: boolean;
  };
}

export interface OrdersResponse extends PaginatedResponse<Order> {
  orders: Order[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalOrders: number;
    hasMore: boolean;
  };
}

export interface ChartResponse {
  chartData: ChartDataPoint[];
  period: string;
  groupBy: string;
}

// Sync Status Types
export interface SyncStatus {
  id: string;
  tenantId: string;
  lastCustomerSync?: string;
  lastProductSync?: string;
  lastOrderSync?: string;
  syncInProgress: boolean;
  lastSyncError?: string;
}

// Filter and Query Types
export interface DateFilter {
  startDate?: string;
  endDate?: string;
}

export interface OrderFilters extends DateFilter {
  status?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface ChartFilters {
  period?: '7d' | '30d' | '90d' | '1y';
  groupBy?: 'day' | 'week' | 'month';
}

// Error Types
export interface ApiError {
  error: string;
  message: string;
  details?: any;
}

// Component Props Types
export interface MetricCardProps {
  title: string;
  value: string | number;
  change?: number;
  icon?: React.ReactNode;
  color?: 'blue' | 'green' | 'yellow' | 'red' | 'purple';
}

export interface ChartCardProps {
  title: string;
  children: React.ReactNode;
  className?: string;
}

// Form Types
export interface LoginForm {
  email: string;
  password: string;
}

export interface RegisterForm extends LoginForm {
  firstName: string;
  lastName: string;
  tenantName: string;
  shopifyStoreName: string;
  shopifyDomain: string;
}
