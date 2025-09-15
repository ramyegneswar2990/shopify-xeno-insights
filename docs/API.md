# API Documentation

## Base URL
```
Development: http://localhost:5000
Production: https://your-domain.com
```

## Authentication

### JWT Token Authentication
Most endpoints require authentication via JWT tokens in the Authorization header:
```
Authorization: Bearer <access_token>
```

### Token Refresh
Access tokens expire after 24 hours. Use refresh tokens to get new access tokens.

## Response Format

### Success Response
```json
{
  "data": {},
  "message": "Operation successful"
}
```

### Error Response
```json
{
  "error": "Error type",
  "message": "Human readable error message",
  "details": {} // Only in development
}
```

## Endpoints

### Authentication

#### POST /api/auth/register
Register a new tenant with admin user.

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "password123",
  "firstName": "John",
  "lastName": "Doe",
  "tenantName": "Example Store",
  "shopifyStoreName": "example-store",
  "shopifyDomain": "example-store.myshopify.com"
}
```

**Response:**
```json
{
  "message": "Registration successful",
  "user": {
    "id": "user_id",
    "email": "admin@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "admin",
    "tenant": {
      "id": "tenant_id",
      "name": "Example Store",
      "shopifyStoreName": "example-store"
    }
  },
  "accessToken": "jwt_access_token",
  "refreshToken": "jwt_refresh_token"
}
```

#### POST /api/auth/login
Login with email and password.

**Request Body:**
```json
{
  "email": "admin@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "user": {
    "id": "user_id",
    "email": "admin@example.com",
    "role": "admin",
    "tenant": {}
  },
  "accessToken": "jwt_access_token",
  "refreshToken": "jwt_refresh_token"
}
```

#### POST /api/auth/refresh
Refresh access token using refresh token.

**Request Body:**
```json
{
  "refreshToken": "jwt_refresh_token"
}
```

**Response:**
```json
{
  "message": "Token refreshed successfully",
  "accessToken": "new_jwt_access_token"
}
```

#### GET /api/auth/me
Get current user profile.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "user": {
    "id": "user_id",
    "email": "admin@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "admin",
    "tenantId": "tenant_id",
    "tenant": {}
  }
}
```

### Tenant Management

#### GET /api/tenants/current
Get current tenant information.

**Headers:**
```
Authorization: Bearer <access_token>
```

**Response:**
```json
{
  "tenant": {
    "id": "tenant_id",
    "name": "Example Store",
    "shopifyStoreName": "example-store",
    "shopifyDomain": "example-store.myshopify.com",
    "isActive": true,
    "plan": "free",
    "_count": {
      "users": 1,
      "customers": 150,
      "products": 25,
      "orders": 300
    }
  }
}
```

#### PUT /api/tenants/current
Update current tenant information (Admin only).

**Headers:**
```
Authorization: Bearer <access_token>
```

**Request Body:**
```json
{
  "name": "Updated Store Name",
  "plan": "pro"
}
```

#### POST /api/tenants/shopify/connect
Connect Shopify store with API credentials (Admin only).

**Request Body:**
```json
{
  "shopifyApiKey": "your_api_key",
  "shopifyApiSecret": "your_api_secret",
  "accessToken": "shopify_access_token",
  "shopifyDomain": "your-store.myshopify.com"
}
```

#### GET /api/tenants/sync-status
Get data synchronization status.

**Response:**
```json
{
  "syncStatus": {
    "id": "sync_id",
    "tenantId": "tenant_id",
    "lastCustomerSync": "2024-01-01T10:00:00Z",
    "lastProductSync": "2024-01-01T10:00:00Z",
    "lastOrderSync": "2024-01-01T10:00:00Z",
    "syncInProgress": false,
    "lastSyncError": null
  }
}
```

### Dashboard Analytics

#### GET /api/dashboard/overview
Get dashboard overview metrics.

**Response:**
```json
{
  "overview": {
    "totalCustomers": 150,
    "totalProducts": 25,
    "totalOrders": 300,
    "totalRevenue": 15000.50,
    "monthlyOrders": 45,
    "weeklyOrders": 12
  }
}
```

#### GET /api/dashboard/orders
Get orders with filtering and pagination.

**Query Parameters:**
- `startDate` (optional): ISO date string
- `endDate` (optional): ISO date string  
- `status` (optional): Financial status filter
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `sortBy` (optional): Sort field (default: createdAt)
- `sortOrder` (optional): asc/desc (default: desc)

**Example:**
```
GET /api/dashboard/orders?startDate=2024-01-01&endDate=2024-01-31&page=1&limit=20
```

**Response:**
```json
{
  "orders": [
    {
      "id": "order_id",
      "shopifyOrderId": "123456",
      "orderNumber": "1001",
      "email": "customer@example.com",
      "totalPrice": 99.99,
      "financialStatus": "paid",
      "createdAt": "2024-01-01T10:00:00Z",
      "customer": {
        "firstName": "John",
        "lastName": "Doe"
      },
      "orderItems": []
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 15,
    "totalOrders": 300,
    "hasMore": true
  }
}
```

#### GET /api/dashboard/orders/chart
Get orders chart data with date grouping.

**Query Parameters:**
- `period`: 7d, 30d, 90d, 1y (default: 30d)
- `groupBy`: day, week, month (default: day)

**Response:**
```json
{
  "chartData": [
    {
      "date": "2024-01-01",
      "orders": 5,
      "revenue": 450.25
    },
    {
      "date": "2024-01-02", 
      "orders": 8,
      "revenue": 720.50
    }
  ],
  "period": "30d",
  "groupBy": "day"
}
```

#### GET /api/dashboard/customers/top
Get top customers by spending.

**Query Parameters:**
- `limit` (optional): Number of customers (default: 5)

**Response:**
```json
{
  "topCustomers": [
    {
      "id": "customer_id",
      "firstName": "John",
      "lastName": "Doe", 
      "email": "john@example.com",
      "totalSpent": 1500.75,
      "ordersCount": 12,
      "createdAt": "2024-01-01T10:00:00Z"
    }
  ]
}
```

#### GET /api/dashboard/analytics/revenue
Get revenue analytics with trends.

**Query Parameters:**
- `period`: 7d, 30d, 90d (default: 30d)

**Response:**
```json
{
  "analytics": {
    "currentPeriod": {
      "revenue": 5000.00,
      "orders": 50,
      "averageOrderValue": 100.00
    },
    "previousPeriod": {
      "revenue": 4500.00,
      "orders": 45,
      "averageOrderValue": 100.00
    },
    "trends": {
      "revenueChange": 11.11,
      "orderChange": 11.11
    },
    "period": "30d"
  }
}
```

### Shopify Integration

#### POST /api/shopify/sync/customers
Sync customers from Shopify (Admin only).

**Response:**
```json
{
  "message": "Customers synced successfully",
  "customerCount": 150
}
```

#### POST /api/shopify/sync/products
Sync products from Shopify (Admin only).

**Response:**
```json
{
  "message": "Products synced successfully", 
  "productCount": 25
}
```

#### POST /api/shopify/sync/orders
Sync orders from Shopify (Admin only).

**Response:**
```json
{
  "message": "Orders synced successfully",
  "orderCount": 300
}
```

#### POST /api/shopify/sync/all
Sync all data from Shopify (Admin only).

**Response:**
```json
{
  "message": "All data synced successfully",
  "results": {
    "customers": 150,
    "products": 25,
    "orders": 300
  }
}
```

#### GET /api/shopify/store-info
Get Shopify store information.

**Response:**
```json
{
  "shop": {
    "id": 123456,
    "name": "Example Store",
    "email": "store@example.com",
    "domain": "example-store.myshopify.com",
    "currency": "USD",
    "timezone": "America/New_York"
  }
}
```

### Webhooks

#### POST /api/webhooks/shopify
Shopify webhook handler (called by Shopify).

**Headers:**
```
X-Shopify-Topic: orders/create
X-Shopify-Shop-Domain: example-store.myshopify.com  
X-Shopify-Hmac-Sha256: webhook_signature
```

**Request Body:** Shopify webhook payload

#### GET /api/webhooks/logs
Get webhook processing logs.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Response:**
```json
{
  "logs": [
    {
      "id": "log_id",
      "webhookType": "orders/create",
      "processed": true,
      "error": null,
      "processedAt": "2024-01-01T10:00:00Z",
      "createdAt": "2024-01-01T10:00:00Z"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalLogs": 100,
    "hasMore": true
  }
}
```

#### GET /api/webhooks/stats
Get webhook statistics.

**Response:**
```json
{
  "stats": {
    "totalWebhooks": 100,
    "successfulWebhooks": 95,
    "failedWebhooks": 5,
    "successRate": 95.0,
    "webhooksByType": [
      {
        "type": "orders/create",
        "count": 50
      },
      {
        "type": "customers/update", 
        "count": 30
      }
    ]
  }
}
```

## Error Codes

### HTTP Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request
- `401` - Unauthorized  
- `403` - Forbidden
- `404` - Not Found
- `409` - Conflict
- `429` - Too Many Requests
- `500` - Internal Server Error

### Common Error Types
- `ValidationError` - Invalid input data
- `AuthenticationError` - Invalid or missing credentials
- `AuthorizationError` - Insufficient permissions
- `NotFoundError` - Resource not found
- `ConflictError` - Resource already exists
- `RateLimitError` - Too many requests

## Rate Limiting

### Default Limits
- **Unauthenticated**: 100 requests per 15 minutes per IP
- **Authenticated**: 1000 requests per 15 minutes per user

### Headers
Response includes rate limit headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

## Testing

### Health Check
```bash
curl http://localhost:5000/health
```

### Register New Tenant
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123",
    "firstName": "John",
    "lastName": "Doe", 
    "tenantName": "Example Store",
    "shopifyStoreName": "example-store",
    "shopifyDomain": "example-store.myshopify.com"
  }'
```

### Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com", 
    "password": "password123"
  }'
```

### Get Dashboard Overview
```bash
curl -H "Authorization: Bearer <access_token>" \
  http://localhost:5000/api/dashboard/overview
```

## SDK Examples

### JavaScript/Node.js
```javascript
const API_BASE = 'http://localhost:5000';

class ShopifyXenoClient {
  constructor(accessToken) {
    this.accessToken = accessToken;
  }
  
  async request(endpoint, options = {}) {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
        ...options.headers
      }
    });
    
    return response.json();
  }
  
  async getDashboardOverview() {
    return this.request('/api/dashboard/overview');
  }
  
  async syncShopifyData() {
    return this.request('/api/shopify/sync/all', { 
      method: 'POST' 
    });
  }
}

// Usage
const client = new ShopifyXenoClient('your_access_token');
const overview = await client.getDashboardOverview();
```

This API provides a complete interface for managing multi-tenant Shopify data ingestion and analytics.
