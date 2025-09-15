# Architecture Documentation

## Overview

The Shopify Xeno Insights Service is built as a multi-tenant SaaS platform that enables Shopify store owners to integrate their store data and gain valuable insights through analytics dashboards.

## Architecture Principles

### 1. Multi-Tenancy
- **Shared Infrastructure**: Single application serves multiple tenants
- **Data Isolation**: Complete separation of tenant data using tenant IDs
- **Resource Sharing**: Efficient use of computing resources across tenants
- **Scalable Design**: Can handle growth in both tenant count and data volume

### 2. Security
- **Authentication**: JWT-based authentication with refresh tokens
- **Authorization**: Role-based access control (admin, user)
- **Data Privacy**: Tenant-specific data access controls
- **API Security**: Rate limiting, CORS, security headers

### 3. Extensibility
- **Modular Design**: Clear separation of concerns
- **Plugin Architecture**: Easy to add new integrations
- **API-First**: All functionality exposed via REST APIs
- **Event-Driven**: Webhook-based real-time synchronization

## System Components

### 1. API Layer (Express.js)
```
/api/auth/*          - Authentication endpoints
/api/tenants/*       - Tenant management
/api/dashboard/*     - Analytics and metrics
/api/shopify/*       - Shopify integration
/api/webhooks/*      - Webhook handlers
```

### 2. Business Logic Layer
- **Services**: Encapsulate business logic
- **Controllers**: Handle HTTP requests/responses
- **Middleware**: Authentication, error handling, validation

### 3. Data Layer (Prisma + SQLite/PostgreSQL)
- **ORM**: Type-safe database access
- **Migrations**: Version-controlled schema changes
- **Multi-tenant Models**: Tenant-isolated data storage

### 4. External Integrations
- **Shopify API**: REST API for data retrieval
- **Webhooks**: Real-time data synchronization
- **Third-party APIs**: Future integrations (email, analytics, etc.)

## Database Design

### Multi-Tenant Strategy
We use a **shared database, shared schema** approach with tenant isolation via tenant IDs:

```sql
-- All tenant-specific tables include tenantId
CREATE TABLE customers (
  id VARCHAR PRIMARY KEY,
  tenantId VARCHAR NOT NULL,
  -- ... other fields
  FOREIGN KEY (tenantId) REFERENCES tenants(id)
);

-- Unique constraints include tenantId
UNIQUE(tenantId, shopifyCustomerId)
```

### Core Entities

#### Tenants
- Central entity for multi-tenancy
- Stores Shopify connection details
- Billing and plan information

#### Users
- Authentication and authorization
- Belongs to a specific tenant
- Role-based permissions

#### Shopify Data Models
- **Customers**: Customer profiles and contact info
- **Products**: Product catalog with variants
- **Orders**: Transaction records with line items
- **OrderItems**: Individual products within orders

#### System Models
- **WebhookLogs**: Audit trail for webhook processing
- **SyncStatus**: Track data synchronization status
- **CustomEvents**: Future custom tracking events

## Data Flow

### 1. Initial Data Import
```
Admin triggers sync → ShopifyService → Shopify API → Database
```

### 2. Real-time Updates
```
Shopify Event → Webhook → WebhookHandler → ShopifyService → Database
```

### 3. Analytics Queries
```
Dashboard → API → Database → Aggregated Data → Charts
```

## Security Architecture

### Authentication Flow
1. User provides email/password
2. Server validates credentials
3. JWT access token generated (24h expiry)
4. Refresh token generated (7 days expiry)
5. Client stores tokens securely

### Authorization Model
- **Admin**: Full access to tenant data and settings
- **User**: Read-only access to analytics and reports

### Data Protection
- Passwords hashed with bcryptjs (12 rounds)
- JWT tokens signed with strong secret
- Tenant data completely isolated
- Input validation and sanitization

## API Design

### RESTful Principles
- Consistent URL patterns
- HTTP status codes for response states
- JSON request/response bodies
- Stateless design

### Error Handling
- Centralized error handling middleware
- Consistent error response format
- Proper HTTP status codes
- Development vs production error details

### Rate Limiting
- IP-based request throttling
- Configurable limits per endpoint
- Different limits for authenticated users

## Performance Considerations

### Database Optimization
- Proper indexing on tenant_id and foreign keys
- Query optimization for analytics
- Connection pooling for high concurrency

### Caching Strategy
- Application-level caching for frequent queries
- Redis for session storage (future)
- CDN for static assets (future)

### Scalability
- Horizontal scaling with load balancers
- Database read replicas for analytics
- Microservices architecture (future)

## Deployment Architecture

### Development
```
Local Machine → SQLite → Node.js → Express
```

### Production
```
Cloud Provider → PostgreSQL → Node.js Cluster → Load Balancer
```

### Infrastructure Components
- **Application Servers**: Node.js instances
- **Database**: PostgreSQL with backups
- **Load Balancer**: Traffic distribution
- **Monitoring**: Logging and metrics
- **CDN**: Static asset delivery

## Monitoring and Observability

### Logging
- Structured JSON logs
- Request/response logging
- Error tracking with stack traces
- Webhook processing audit trail

### Metrics
- API response times
- Database query performance
- Webhook processing success rates
- User activity patterns

### Health Checks
- Database connectivity
- External API availability
- System resource usage

## Future Enhancements

### Technical Improvements
1. **Microservices**: Break down monolith
2. **GraphQL**: More flexible API queries
3. **Event Sourcing**: Complete audit trail
4. **CQRS**: Separate read/write models

### Feature Additions
1. **Real-time Dashboard**: WebSocket updates
2. **Custom Reports**: User-defined analytics
3. **Email Integration**: Automated notifications
4. **Mobile API**: React Native support

### Operational Enhancements
1. **CI/CD Pipeline**: Automated deployments
2. **Monitoring**: APM and alerting
3. **Backup Strategy**: Automated backups
4. **Security Scanning**: Vulnerability assessment

## Assumptions Made

1. **Shopify Focus**: Primary integration is with Shopify
2. **Growth Pattern**: Moderate growth with predictable scaling
3. **Data Retention**: Long-term storage for analytics
4. **Compliance**: Standard data privacy requirements
5. **Performance**: Sub-second API response times acceptable

## Risk Mitigation

### Technical Risks
- **Database Performance**: Indexing and query optimization
- **API Rate Limits**: Exponential backoff and queuing
- **Data Consistency**: Transaction boundaries and rollbacks

### Business Risks
- **Data Loss**: Regular backups and replication
- **Security Breach**: Multiple layers of security
- **Vendor Lock-in**: Abstraction layers for external services

This architecture provides a solid foundation for a multi-tenant SaaS platform while maintaining flexibility for future growth and feature additions.
