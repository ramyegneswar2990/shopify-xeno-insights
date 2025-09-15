const axios = require('axios');
const prisma = require('../src/config/database');
const ShopifyService = require('../src/services/shopifyService');

async function setupWebhooks() {
  try {
    // Get the tenant
    const tenant = await prisma.tenant.findFirst({
      where: { id: 'cmfk5qxl100049zlkufps12c9' },
      include: { syncStatus: true }
    });

    if (!tenant) {
      console.error('❌ Tenant not found');
      return;
    }

    console.log(`🔍 Found tenant: ${tenant.name} (${tenant.shopifyDomain})`);

    // Initialize Shopify service
    const shopify = new ShopifyService(tenant);
    
    // Get your public URL (you'll need to replace this with your actual public URL)
    const webhookUrl = 'YOUR_PUBLIC_URL'; // e.g., 'https://yoursubdomain.loca.lt' or your ngrok URL
    
    if (!webhookUrl || webhookUrl === 'YOUR_PUBLIC_URL') {
      console.error('❌ Please update the webhookUrl in this script with your public URL');
      return;
    }

    const webhooks = [
      'customers/create',
      'customers/update',
      'orders/create',
      'orders/updated'
    ];

    console.log('🔄 Setting up webhooks...');

    for (const topic of webhooks) {
      try {
        const response = await shopify.makeRequest('/webhooks.json', 'POST', {
          webhook: {
            topic,
            address: `${webhookUrl}/api/webhooks/shopify`,
            format: 'json'
          }
        });
        console.log(`✅ Registered webhook for ${topic}`);
      } catch (error) {
        if (error.response?.data?.errors?.includes('has already been taken')) {
          console.log(`ℹ️ Webhook already exists for ${topic}`);
        } else {
          console.error(`❌ Failed to register webhook for ${topic}:`, error.message);
          if (error.response?.data) {
            console.error('Error details:', error.response.data);
          }
        }
      }
    }

    console.log('\n🎉 Webhook setup completed!');
    console.log('\n📝 Next steps:');
    console.log('1. Test the webhooks by creating a test order in your Shopify store');
    console.log('2. Check your backend logs for webhook events');
    console.log('3. Verify data in your database');
  } catch (error) {
    console.error('❌ Error setting up webhooks:', error);
  } finally {
    await prisma.$disconnect();
  }
}

// Run the setup
setupWebhooks();
