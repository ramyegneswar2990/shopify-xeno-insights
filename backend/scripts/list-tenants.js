const { PrismaClient } = require('@prisma/client');

async function listTenants() {
  const prisma = new PrismaClient();
  
  try {
    console.log('Fetching tenants...');
    const tenants = await prisma.tenant.findMany({
      select: {
        id: true,
        name: true,
        shopifyStoreName: true,
        shopifyDomain: true,
        isActive: true,
        webhookSecret: true,
        _count: {
          select: { orders: true, customers: true }
        }
      }
    });

    if (tenants.length === 0) {
      console.log('No tenants found in the database.');
      console.log('Please create a tenant first using the create-test-tenant.js script.');
      return;
    }

    console.log('\n=== Tenants ===');
    console.table(tenants.map(t => ({
      'ID': t.id,
      'Name': t.name,
      'Shopify Domain': t.shopifyDomain,
      'Active': t.isActive ? '✅' : '❌',
      'Order Count': t._count.orders,
      'Customer Count': t._count.customers,
      'Webhook Secret': t.webhookSecret ? '✅' : '❌'
    })));

  } catch (error) {
    console.error('Error fetching tenants:', error);
  } finally {
    await prisma.$disconnect();
  }
}

listTenants();
