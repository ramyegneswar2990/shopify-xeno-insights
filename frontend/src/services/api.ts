import axios, { AxiosResponse } from 'axios';
import {
  AuthResponse,
  LoginForm,
  RegisterForm,
  User,
  DashboardOverview,
  Customer,
  OrdersResponse,
  ChartResponse,
  RevenueAnalytics,
  Tenant,
  SyncStatus,
  OrderFilters,
  ChartFilters
} from '../types';

// API Configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token management
let accessToken: string | null = localStorage.getItem('accessToken');
let refreshToken: string | null = localStorage.getItem('refreshToken');

// Request interceptor to add auth token
apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

// Response interceptor to handle token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;

    if (error.response?.status === 401 && !original._retry && refreshToken) {
      original._retry = true;
      
      try {
        const response = await axios.post(`${API_BASE_URL}/api/auth/refresh`, {
          refreshToken
        });
        
        const { accessToken: newAccessToken } = response.data;
        setTokens(newAccessToken, refreshToken);
        
        // Retry original request with new token
        original.headers.Authorization = `Bearer ${newAccessToken}`;
        return apiClient(original);
      } catch (refreshError) {
        // Refresh failed, redirect to login
        clearTokens();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// Token management functions
export const setTokens = (newAccessToken: string, newRefreshToken: string) => {
  accessToken = newAccessToken;
  refreshToken = newRefreshToken;
  localStorage.setItem('accessToken', newAccessToken);
  localStorage.setItem('refreshToken', newRefreshToken);
};

export const clearTokens = () => {
  accessToken = null;
  refreshToken = null;
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
};

export const getAccessToken = () => accessToken;

// API Service Class
class ApiService {
  // Authentication endpoints
  async login(credentials: LoginForm): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await apiClient.post('/api/auth/login', credentials);
    const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data;
    setTokens(newAccessToken, newRefreshToken);
    return response.data;
  }

  async register(userData: RegisterForm): Promise<AuthResponse> {
    const response: AxiosResponse<AuthResponse> = await apiClient.post('/api/auth/register', userData);
    const { accessToken: newAccessToken, refreshToken: newRefreshToken } = response.data;
    setTokens(newAccessToken, newRefreshToken);
    return response.data;
  }

  async logout(): Promise<void> {
    try {
      await apiClient.post('/api/auth/logout');
    } finally {
      clearTokens();
    }
  }

  async getCurrentUser(): Promise<{ user: User }> {
    const response: AxiosResponse<{ user: User }> = await apiClient.get('/api/auth/me');
    return response.data;
  }

  // Dashboard endpoints
  async getDashboardOverview(): Promise<{ overview: DashboardOverview }> {
    const response: AxiosResponse<{ overview: DashboardOverview }> = await apiClient.get('/api/dashboard/overview');
    return response.data;
  }

  async getTopCustomers(limit: number = 5): Promise<{ topCustomers: Customer[] }> {
    const response: AxiosResponse<{ topCustomers: Customer[] }> = await apiClient.get(`/api/dashboard/customers/top?limit=${limit}`);
    return response.data;
  }

  async getOrders(filters: OrderFilters = {}): Promise<OrdersResponse> {
    const params = new URLSearchParams();
    
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.status) params.append('status', filters.status);
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.limit) params.append('limit', filters.limit.toString());
    if (filters.sortBy) params.append('sortBy', filters.sortBy);
    if (filters.sortOrder) params.append('sortOrder', filters.sortOrder);

    const response: AxiosResponse<OrdersResponse> = await apiClient.get(`/api/dashboard/orders?${params}`);
    return response.data;
  }

  async getOrdersChart(filters: ChartFilters = {}): Promise<ChartResponse> {
    const params = new URLSearchParams();
    
    if (filters.period) params.append('period', filters.period);
    if (filters.groupBy) params.append('groupBy', filters.groupBy);

    const response: AxiosResponse<ChartResponse> = await apiClient.get(`/api/dashboard/orders/chart?${params}`);
    return response.data;
  }

  async getRevenueAnalytics(period: string = '30d'): Promise<{ analytics: RevenueAnalytics }> {
    const response: AxiosResponse<{ analytics: RevenueAnalytics }> = await apiClient.get(`/api/dashboard/analytics/revenue?period=${period}`);
    return response.data;
  }

  // Tenant endpoints
  async getCurrentTenant(): Promise<{ tenant: Tenant }> {
    const response: AxiosResponse<{ tenant: Tenant }> = await apiClient.get('/api/tenants/current');
    return response.data;
  }

  async getSyncStatus(): Promise<{ syncStatus: SyncStatus }> {
    const response: AxiosResponse<{ syncStatus: SyncStatus }> = await apiClient.get('/api/tenants/sync-status');
    return response.data;
  }

  async connectShopifyStore(credentials: {
    shopifyApiKey: string;
    shopifyApiSecret: string;
    accessToken: string;
    shopifyDomain: string;
  }): Promise<any> {
    const response = await apiClient.post('/api/tenants/shopify/connect', credentials);
    return response.data;
  }

  // Shopify sync endpoints
  async syncCustomers(): Promise<any> {
    const response = await apiClient.post('/api/shopify/sync/customers');
    return response.data;
  }

  async syncProducts(): Promise<any> {
    const response = await apiClient.post('/api/shopify/sync/products');
    return response.data;
  }

  async syncOrders(): Promise<any> {
    const response = await apiClient.post('/api/shopify/sync/orders');
    return response.data;
  }

  async syncAllData(): Promise<any> {
    const response = await apiClient.post('/api/shopify/sync/all');
    return response.data;
  }

  async getShopInfo(): Promise<any> {
    const response = await apiClient.get('/api/shopify/store-info');
    return response.data;
  }

  // Webhook endpoints
  async getWebhookLogs(page: number = 1, limit: number = 20): Promise<any> {
    const response = await apiClient.get(`/api/webhooks/logs?page=${page}&limit=${limit}`);
    return response.data;
  }

  async getWebhookStats(): Promise<any> {
    const response = await apiClient.get('/api/webhooks/stats');
    return response.data;
  }

  // Health check
  async healthCheck(): Promise<any> {
    const response = await apiClient.get('/health');
    return response.data;
  }
}

// Export singleton instance
export const apiService = new ApiService();

// Export utility functions
export { apiClient };

// Export error handler
export const handleApiError = (error: any): string => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  } else if (error.message) {
    return error.message;
  } else {
    return 'An unexpected error occurred';
  }
};
