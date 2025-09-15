const { PrismaClient } = require('@prisma/client');

async function checkTenants() {
  const prisma = new PrismaClient();
  
  try {
    console.log('Checking for tenants in the database...');
    const tenants = await prisma.tenant.findMany();
    
    if (tenants.length === 0) {
      console.log('No tenants found in the database.');
      console.log('Please create a tenant first with your Shopify store details.');
    } else {
      console.log('Found tenants:');
      console.log(JSON.stringify(tenants, null, 2));
    }
  } catch (error) {
    console.error('Error checking tenants:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkTenants();
