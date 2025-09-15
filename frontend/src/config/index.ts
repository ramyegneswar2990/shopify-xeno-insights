// API Configuration
export const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

// App Configuration
export const APP_NAME = 'Shopify Xeno Insights';
export const APP_DESCRIPTION = 'Multi-tenant Shopify Data Ingestion & Insights Service';

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_UPLOAD_SIZE = 5 * 1024 * 1024; // 5MB

// Date & Time
export const DATE_FORMAT = 'MMM d, yyyy';
export const DATE_TIME_FORMAT = 'MMM d, yyyy h:mm a';

// Local Storage Keys
export const AUTH_TOKEN_KEY = 'auth_token';
export const REFRESH_TOKEN_KEY = 'refresh_token';
export const USER_DATA_KEY = 'user_data';

// Feature Flags
export const FEATURE_FLAGS = {
  ENABLE_ANALYTICS: process.env.REACT_APP_ENABLE_ANALYTICS === 'true',
  ENABLE_EXPERIMENTAL: process.env.REACT_APP_ENABLE_EXPERIMENTAL === 'true',
};

// Validation Constants
export const VALIDATION = {
  PASSWORD: {
    MIN_LENGTH: 8,
    MAX_LENGTH: 50,
    PATTERN: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
    MESSAGE: 'Password must be at least 8 characters long and include at least one uppercase letter, one lowercase letter, one number, and one special character',
  },
  EMAIL: {
    PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    MESSAGE: 'Please enter a valid email address',
  },
};

// API Endpoints
export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    REFRESH: '/auth/refresh',
    LOGOUT: '/auth/logout',
    ME: '/auth/me',
  },
  TENANTS: {
    BASE: '/tenants',
    BY_ID: (id: string) => `/tenants/${id}`,
  },
  CUSTOMERS: {
    BASE: '/customers',
    BY_ID: (id: string) => `/customers/${id}`,
    IMPORT: '/customers/import',
  },
  ORDERS: {
    BASE: '/orders',
    BY_ID: (id: string) => `/orders/${id}`,
    STATS: '/orders/stats',
  },
  PRODUCTS: {
    BASE: '/products',
    BY_ID: (id: string) => `/products/${id}`,
  },
  DASHBOARD: {
    OVERVIEW: '/dashboard/overview',
    METRICS: '/dashboard/metrics',
  },
};

// Navigation
export const NAVIGATION = {
  DASHBOARD: '/dashboard',
  CUSTOMERS: '/customers',
  ORDERS: '/orders',
  PRODUCTS: '/products',
  SETTINGS: '/settings',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
};

// Export all config as default
export default {
  API_BASE_URL,
  APP_NAME,
  APP_DESCRIPTION,
  DEFAULT_PAGE_SIZE,
  MAX_UPLOAD_SIZE,
  DATE_FORMAT,
  DATE_TIME_FORMAT,
  AUTH_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  USER_DATA_KEY,
  FEATURE_FLAGS,
  VALIDATION,
  API_ENDPOINTS,
  NAVIGATION,
};
