# Database Seeding

This document explains how to use the seeding functionality to populate your development database with demo data.

## Overview

The seeding script creates a complete demo environment with:

- A demo tenant (Shopify store)
- An admin user
- Multiple customers with varying purchase histories
- A selection of products across different categories
- 50 sample orders with order items
- Webhook logs from various Shopify events
- Custom events for analytics purposes

## Running the Seed Script

You can run the seeding script with npm:

```bash
# Navigate to the backend directory
cd backend

# Run the seed script
npm run db:seed
```

## Demo Credentials

After running the seed script, you can log in with these credentials:

- **Email**: admin@example.com
- **Password**: password123

## Demo Data Details

The seed script creates the following data:

1. **Tenant**:
   - Name: Demo Store
   - Shopify Domain: demo-store.myshopify.com

2. **Admin User**:
   - Email: admin@example.com
   - Password: password123

3. **Customers**:
   - 7 customers with different purchase histories
   - Varying total spent amounts (from $675.50 to $4,100.25)
   - Different order counts (from 2 to 15 orders)

4. **Products**:
   - 7 products across different categories (Electronics, Kitchen, Clothing, etc.)
   - Price range from $19.99 to $99.99
   - Vendors include TechCorp, HomeGoods, EcoWear, FitLife

5. **Orders**:
   - 50 orders spread across the last 90 days
   - Random distribution of products per order
   - Varying fulfillment statuses (fulfilled, unfulfilled)
   - Different financial statuses (paid, pending, authorized)

6. **Webhook Logs**:
   - 20 webhook logs for various Shopify events
   - 90% processed successfully, 10% with errors

7. **Custom Events**:
   - 30 custom events (cart_abandoned, checkout_started, product_viewed, newsletter_signup)
   - Associated with random customers and sessions

## Customizing the Seed Script

You can modify the `backend/src/config/seed.js` file to change the seed data according to your needs:

- Adjust the number of customers, products, or orders
- Change the data ranges for order dates
- Modify product categories and pricing
- Customize customer spending patterns

## Running in Production

The seed script is intended for development and testing environments only. **DO NOT** run this script in a production environment as it will delete all existing data before creating demo data.

## Troubleshooting

If you encounter issues when running the seed script:

1. Ensure your database connection is properly configured in `.env`
2. Check that all required dependencies are installed
3. Verify that your Prisma schema is up to date with `npx prisma db push`
4. Look for detailed error messages in the console output

If errors persist, try resetting the database with `npx prisma migrate reset` and then run the seed script again.
