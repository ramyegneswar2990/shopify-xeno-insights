# Shopify Xeno Insights Service

A multi-tenant Shopify data ingestion and analytics platform that helps enterprise retailers onboard, integrate, and analyze their customer data.

## 🎯 Project Overview

This project simulates how Xeno helps enterprise retailers by providing:
- **Multi-tenant architecture** with data isolation
- **Shopify API integration** for data ingestion  
- **Real-time webhook synchronization**
- **Analytics dashboard** with insights and metrics
- **RESTful APIs** for frontend integration

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend       │    │   Database      │
│   (React)       │◄───┤   (Node.js)     │◄───┤   (SQLite/      │
│                 │    │                 │    │   PostgreSQL)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │   Shopify API   │
                       │   + Webhooks    │
                       └─────────────────┘
```

## 🚀 Features Implemented

### ✅ Backend Service (Node.js + Express)
- **Authentication & Authorization**: JWT-based auth with role management
- **Multi-tenant Architecture**: Complete tenant isolation with shared infrastructure
- **Shopify Integration**: Full CRUD operations for customers, products, orders
- **Webhook Handlers**: Real-time data synchronization
- **Analytics APIs**: Dashboard metrics and insights endpoints
- **Error Handling**: Comprehensive error management and logging

### ✅ Database Design (Prisma + SQLite)
- **Multi-tenant schema** with tenant isolation
- **Shopify data models**: Customers, Products, Orders, OrderItems
- **User management**: Authentication and role-based access
- **Webhook logging**: Track and debug webhook events
- **Sync status tracking**: Monitor data synchronization

### ✅ API Endpoints

#### Authentication
- `POST /api/auth/register` - Register new tenant with user
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get current user profile

#### Tenant Management
- `GET /api/tenants/current` - Get tenant info
- `PUT /api/tenants/current` - Update tenant
- `POST /api/tenants/shopify/connect` - Connect Shopify store
- `GET /api/tenants/sync-status` - Get sync status

#### Dashboard Analytics
- `GET /api/dashboard/overview` - Dashboard overview metrics
- `GET /api/dashboard/orders` - Orders with filtering
- `GET /api/dashboard/orders/chart` - Orders chart data
- `GET /api/dashboard/customers/top` - Top customers by spend
- `GET /api/dashboard/analytics/revenue` - Revenue analytics

#### Shopify Integration
- `POST /api/shopify/sync/customers` - Sync customers
- `POST /api/shopify/sync/products` - Sync products
- `POST /api/shopify/sync/orders` - Sync orders
- `POST /api/shopify/sync/all` - Full sync
- `GET /api/shopify/store-info` - Store information

#### Webhooks
- `POST /api/webhooks/shopify` - Shopify webhook handler
- `GET /api/webhooks/logs` - Webhook logs
- `GET /api/webhooks/stats` - Webhook statistics

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **Prisma** - Database ORM
- **SQLite** - Database (dev), PostgreSQL (production)
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **axios** - HTTP client for Shopify API

### Security & Middleware
- **Helmet** - Security headers
- **CORS** - Cross-origin requests
- **Rate Limiting** - Request throttling
- **Morgan** - Request logging

## 📁 Project Structure

```
shopify-xeno-insights/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── tenants.js
│   │   │   ├── dashboard.js
│   │   │   ├── shopify.js
│   │   │   └── webhooks.js
│   │   ├── services/
│   │   │   └── shopifyService.js
│   │   └── server.js
│   ├── prisma/
│   │   └── schema.prisma
│   ├── package.json
│   └── .env
├── frontend/ (to be implemented)
├── docs/
└── README.md
```

## 🚦 Getting Started

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Shopify development store (free)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd shopify-xeno-insights
```

2. **Install backend dependencies**
```bash
cd backend
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Set up the database**
```bash
npx prisma generate
npx prisma db push
```

5. **Seed the database with demo data** (optional)
```bash
npm run db:seed
```

   This creates demo data including customers, orders, products, and more. See [SEEDING.md](docs/SEEDING.md) for details.

6. **Start the development server**
```bash
npm run dev
```

The backend server will start on `http://localhost:5000`

### Environment Variables

```env
# Database
DATABASE_URL="file:./dev.db"

# Server
PORT=5000
NODE_ENV=development

# JWT
JWT_SECRET=your-jwt-secret

# CORS
FRONTEND_URL=http://localhost:3000

# Shopify (configure after connecting store)
SHOPIFY_API_KEY=your-api-key
SHOPIFY_API_SECRET=your-api-secret
SHOPIFY_WEBHOOK_SECRET=your-webhook-secret
```

## 📊 Database Schema

The database follows a multi-tenant architecture with the following key entities:

- **Tenants** - Individual Shopify stores
- **Users** - Store administrators and users
- **Customers** - Shopify customers
- **Products** - Shopify products
- **Orders** - Shopify orders with line items
- **WebhookLogs** - Webhook processing logs
- **SyncStatus** - Data synchronization tracking

## 🔗 Shopify Integration

### Setup Process
1. Create a Shopify development store
2. Register your application with Shopify
3. Configure API credentials in tenant settings
4. Set up webhooks for real-time sync
5. Perform initial data import

### Supported Webhooks
- `orders/create` - New order created
- `orders/updated` - Order updated
- `orders/paid` - Order payment completed
- `orders/cancelled` - Order cancelled
- `customers/create` - New customer registered
- `customers/update` - Customer updated
- `products/create` - New product added
- `products/update` - Product updated

## 🔒 Security Features

- **JWT Authentication** with refresh tokens
- **Password hashing** with bcryptjs
- **Rate limiting** to prevent abuse
- **CORS protection** for cross-origin requests
- **Helmet security headers**
- **Input validation** and sanitization
- **Tenant data isolation**

## 📈 Analytics & Insights

The platform provides comprehensive analytics including:

- **Overview Metrics**: Customers, orders, revenue counts
- **Revenue Analytics**: Trends and period comparisons  
- **Customer Insights**: Top customers, segmentation
- **Product Performance**: Best sellers, inventory metrics
- **Order Analytics**: Daily/monthly breakdowns with filtering
- **Real-time Sync Status**: Data freshness tracking

## 🧪 Testing

Test the API endpoints using the provided examples:

```bash
# Health check
curl http://localhost:5000/health

# Register new tenant
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123",
    "tenantName": "Example Store",
    "shopifyStoreName": "example-store",
    "shopifyDomain": "example-store.myshopify.com"
  }'

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "password123"
  }'
```

## 🚀 Deployment

### Production Considerations

1. **Database**: Switch to PostgreSQL for production
2. **Environment**: Set NODE_ENV=production
3. **Security**: Update JWT secrets and API keys
4. **Monitoring**: Add logging and monitoring services
5. **Scaling**: Consider Redis for caching and sessions

### Platform Options
- **Railway** - Easy deployment with database
- **Render** - Zero-config deployments  
- **Heroku** - Traditional PaaS option
- **Vercel** - For full-stack deployments

## 📝 Next Steps for Production

1. **Frontend Development**: React dashboard with charts
2. **Enhanced Security**: Webhook signature verification
3. **Performance**: Database indexing and query optimization  
4. **Monitoring**: Application performance monitoring
5. **Testing**: Unit and integration test suite
6. **Documentation**: API documentation with Swagger
7. **CI/CD**: Automated deployment pipeline

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 📧 Support

For questions and support, please open an issue in the repository or contact the development team.

---

**Built with ❤️ for the Shopify ecosystem**
