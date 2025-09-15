const bcrypt = require('bcryptjs');
const prisma = require('./database');

async function seedDatabase() {
  console.log('🌱 Starting database seeding...');

  try {
    // Clear existing data (in reverse order due to foreign keys)
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.customEvent.deleteMany();
    await prisma.customer.deleteMany();
    await prisma.product.deleteMany();
    await prisma.webhookLog.deleteMany();
    await prisma.syncStatus.deleteMany();
    await prisma.user.deleteMany();
    await prisma.tenant.deleteMany();

    // Create demo tenant
    const tenant = await prisma.tenant.create({
      data: {
        name: 'Demo Store',
        shopifyStoreName: 'demo-store',
        shopifyDomain: 'demo-store.myshopify.com',
        shopifyApiKey: 'demo-api-key',
        shopifyApiSecret: 'demo-api-secret',
        accessToken: 'demo-access-token',
        webhookSecret: 'demo-webhook-secret',
        isActive: true,
        plan: 'pro'
      }
    });

    // Create demo admin user
    const hashedPassword = await bcrypt.hash('password123', 12);
    await prisma.user.create({
      data: {
        email: 'admin@example.com',
        password: hashedPassword,
        firstName: 'Demo',
        lastName: 'Admin',
        role: 'admin',
        tenantId: tenant.id
      }
    });

    // Create sync status
    await prisma.syncStatus.create({
      data: {
        tenantId: tenant.id,
        lastCustomerSync: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        lastProductSync: new Date(Date.now() - 3 * 60 * 60 * 1000),  // 3 hours ago
        lastOrderSync: new Date(Date.now() - 1 * 60 * 60 * 1000),    // 1 hour ago
        syncInProgress: false
      }
    });

    // Create demo customers
    const customers = [];
    const customerData = [
      { firstName: 'John', lastName: 'Smith', email: 'john.smith@example.com', totalSpent: 2500.00, ordersCount: 8 },
      { firstName: 'Sarah', lastName: 'Johnson', email: 'sarah.j@example.com', totalSpent: 1800.50, ordersCount: 5 },
      { firstName: 'Mike', lastName: 'Brown', email: 'mike.brown@example.com', totalSpent: 3200.75, ordersCount: 12 },
      { firstName: 'Emily', lastName: 'Davis', email: 'emily.davis@example.com', totalSpent: 950.00, ordersCount: 3 },
      { firstName: 'David', lastName: 'Wilson', email: 'david.w@example.com', totalSpent: 4100.25, ordersCount: 15 },
      { firstName: 'Lisa', lastName: 'Anderson', email: 'lisa.anderson@example.com', totalSpent: 675.50, ordersCount: 2 },
      { firstName: 'James', lastName: 'Taylor', email: 'james.taylor@example.com', totalSpent: 1450.00, ordersCount: 6 }
    ];

    for (let i = 0; i < customerData.length; i++) {
      const customer = await prisma.customer.create({
        data: {
          shopifyCustomerId: `customer_${i + 1}`,
          firstName: customerData[i].firstName,
          lastName: customerData[i].lastName,
          email: customerData[i].email,
          phone: `+1-555-${String(i + 1).padStart(3, '0')}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
          acceptsMarketing: Math.random() > 0.3,
          totalSpent: customerData[i].totalSpent,
          ordersCount: customerData[i].ordersCount,
          state: 'enabled',
          tags: JSON.stringify(['VIP', 'Newsletter']),
          shopifyCreatedAt: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
          tenantId: tenant.id
        }
      });
      customers.push(customer);
    }

    // Create demo products
    const products = [];
    const productData = [
      { title: 'Wireless Bluetooth Headphones', vendor: 'TechCorp', productType: 'Electronics', price: 99.99 },
      { title: 'Premium Coffee Mug', vendor: 'HomeGoods', productType: 'Kitchen', price: 24.99 },
      { title: 'Organic Cotton T-Shirt', vendor: 'EcoWear', productType: 'Clothing', price: 29.99 },
      { title: 'Smartphone Case', vendor: 'TechCorp', productType: 'Electronics', price: 19.99 },
      { title: 'Yoga Mat', vendor: 'FitLife', productType: 'Fitness', price: 45.00 },
      { title: 'Stainless Steel Water Bottle', vendor: 'EcoWear', productType: 'Accessories', price: 34.99 },
      { title: 'Desk Lamp', vendor: 'HomeGoods', productType: 'Furniture', price: 78.50 }
    ];

    for (let i = 0; i < productData.length; i++) {
      const product = await prisma.product.create({
        data: {
          shopifyProductId: `product_${i + 1}`,
          title: productData[i].title,
          handle: productData[i].title.toLowerCase().replace(/\s+/g, '-'),
          bodyHtml: `<p>High-quality ${productData[i].title.toLowerCase()} perfect for everyday use.</p>`,
          vendor: productData[i].vendor,
          productType: productData[i].productType,
          tags: JSON.stringify(['Popular', 'Featured']),
          status: 'active',
          publishedScope: 'web',
          variants: JSON.stringify([{
            id: `variant_${i + 1}`,
            price: productData[i].price,
            sku: `SKU-${String(i + 1).padStart(3, '0')}`,
            inventory_quantity: Math.floor(Math.random() * 100) + 10
          }]),
          shopifyCreatedAt: new Date(Date.now() - Math.random() * 180 * 24 * 60 * 60 * 1000),
          tenantId: tenant.id
        }
      });
      products.push(product);
    }

    // Create demo orders
    const orders = [];
    const orderCount = 50;

    for (let i = 0; i < orderCount; i++) {
      const customer = customers[Math.floor(Math.random() * customers.length)];
      const orderDate = new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000);
      const itemCount = Math.floor(Math.random() * 3) + 1;
      
      let subtotal = 0;
      const orderItems = [];
      
      for (let j = 0; j < itemCount; j++) {
        const product = products[Math.floor(Math.random() * products.length)];
        const quantity = Math.floor(Math.random() * 3) + 1;
        const variants = JSON.parse(product.variants);
        const price = variants[0].price;
        
        orderItems.push({
          product,
          quantity,
          price: price,
          total: price * quantity
        });
        
        subtotal += price * quantity;
      }

      const tax = subtotal * 0.08; // 8% tax
      const shipping = subtotal > 50 ? 0 : 9.99;
      const total = subtotal + tax + shipping;

      const order = await prisma.order.create({
        data: {
          shopifyOrderId: `order_${i + 1}`,
          orderNumber: `${1000 + i}`,
          email: customer.email,
          name: `${customer.firstName} ${customer.lastName}`,
          currency: 'USD',
          subtotalPrice: subtotal,
          totalPrice: total,
          totalTax: tax,
          currentSubtotalPrice: subtotal,
          currentTotalPrice: total,
          currentTotalTax: tax,
          totalDiscounts: 0,
          financialStatus: ['paid', 'pending', 'authorized'][Math.floor(Math.random() * 3)],
          fulfillmentStatus: Math.random() > 0.5 ? 'fulfilled' : null,
          tags: JSON.stringify(['Online', 'Standard']),
          billingAddress: JSON.stringify({
            first_name: customer.firstName,
            last_name: customer.lastName,
            address1: '123 Main St',
            city: 'Anytown',
            province: 'CA',
            zip: '12345',
            country: 'United States'
          }),
          shippingAddress: JSON.stringify({
            first_name: customer.firstName,
            last_name: customer.lastName,
            address1: '123 Main St',
            city: 'Anytown',
            province: 'CA',
            zip: '12345',
            country: 'United States'
          }),
          processedAt: orderDate,
          createdAt: orderDate,
          shopifyCreatedAt: orderDate,
          tenantId: tenant.id,
          customerId: customer.id
        }
      });

      // Create order items
      for (const item of orderItems) {
        await prisma.orderItem.create({
          data: {
            shopifyLineItemId: `line_item_${i + 1}_${Math.random().toString(36).substr(2, 9)}`,
            title: item.product.title,
            quantity: item.quantity,
            price: item.price,
            totalDiscount: 0,
            sku: JSON.parse(item.product.variants)[0].sku,
            vendor: item.product.vendor,
            productExists: true,
            fulfillableQuantity: item.quantity,
            requiresShipping: true,
            taxable: true,
            orderId: order.id,
            productId: item.product.id
          }
        });
      }

      orders.push(order);
    }

    // Create some webhook logs
    const webhookTypes = ['orders/create', 'orders/updated', 'customers/create', 'customers/update', 'products/create'];
    for (let i = 0; i < 20; i++) {
      await prisma.webhookLog.create({
        data: {
          webhookType: webhookTypes[Math.floor(Math.random() * webhookTypes.length)],
          payload: { id: `webhook_${i + 1}`, test: true },
          processed: Math.random() > 0.1, // 90% success rate
          error: Math.random() > 0.9 ? 'Sample error message' : null,
          processedAt: Math.random() > 0.1 ? new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000) : null,
          createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
          tenantId: tenant.id
        }
      });
    }

    // Create some custom events
    const eventTypes = ['cart_abandoned', 'checkout_started', 'product_viewed', 'newsletter_signup'];
    for (let i = 0; i < 30; i++) {
      await prisma.customEvent.create({
        data: {
          eventType: eventTypes[Math.floor(Math.random() * eventTypes.length)],
          eventData: {
            user_agent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            page_url: 'https://demo-store.myshopify.com/products/sample',
            session_id: `session_${i + 1}`
          },
          customerId: Math.random() > 0.3 ? customers[Math.floor(Math.random() * customers.length)].id : null,
          sessionId: `session_${Math.floor(Math.random() * 1000)}`,
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          ipAddress: `192.168.1.${Math.floor(Math.random() * 254) + 1}`,
          createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
          tenantId: tenant.id
        }
      });
    }

    console.log('✅ Database seeded successfully!');
    console.log(`Created:`);
    console.log(`- 1 tenant`);
    console.log(`- 1 admin user`);
    console.log(`- ${customers.length} customers`);
    console.log(`- ${products.length} products`);
    console.log(`- ${orders.length} orders`);
    console.log(`- 20 webhook logs`);
    console.log(`- 30 custom events`);
    console.log('');
    console.log('Demo login credentials:');
    console.log('Email: admin@example.com');
    console.log('Password: password123');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Run the seed if this file is executed directly
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('🎉 Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = seedDatabase;
