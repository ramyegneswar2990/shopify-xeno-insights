const { PrismaClient } = require('@prisma/client');

async function checkData() {
  const prisma = new PrismaClient();
  
  try {
    console.log('Checking database for data...');
    
    // Get tenant count
    const tenantCount = await prisma.tenant.count();
    console.log(`\n=== Tenants: ${tenantCount} ===`);
    
    if (tenantCount > 0) {
      const tenants = await prisma.tenant.findMany({
        select: {
          id: true,
          name: true,
          shopifyDomain: true,
          _count: {
            select: { 
              orders: true, 
              customers: true,
              webhookLogs: true
            }
          }
        }
      });
      
      console.table(tenants.map(t => ({
        'Name': t.name,
        'Shopify Domain': t.shopifyDomain,
        'Orders': t._count.orders,
        'Customers': t._count.customers,
        'Webhook Logs': t._count.webhookLogs
      })));
      
      // If we have a tenant, check webhook logs
      if (tenants.length > 0) {
        const logs = await prisma.webhookLog.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            topic: true,
            status: true,
            error: true,
            createdAt: true
          }
        });
        
        console.log('\n=== Recent Webhook Logs ===');
        console.table(logs);
      }
    }
    
  } catch (error) {
    console.error('Error checking data:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkData();
