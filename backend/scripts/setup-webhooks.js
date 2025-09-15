const { PrismaClient } = require('@prisma/client');
const ShopifyService = require('../src/services/shopifyService');

// Initialize Prisma client
const prisma = new PrismaClient();

// Handle unhandled promise rejections
process.on('unhandledRejection', (error) => {
  console.error('Unhandled Rejection:', error);
  process.exit(1);
});

// Webhook topics to register
const WEBHOOK_TOPICS = [
  'customers/create',
  'customers/update',
  'orders/create',
  'orders/updated',
  'products/create',
  'products/update'
];

// Get the base URL for webhooks
const getWebhookUrl = (tenant) => {
  if (process.env.NODE_ENV === 'production') {
    return `${process.env.APP_URL}/api/webhooks/shopify`;
  }
  
  // For development, use the webhook.site URL for testing
  // Replace with your actual webhook.site URL or use the one from environment
  const devWebhookUrl = process.env.DEV_WEBHOOK_URL || 
                       'https://webhook.site/44c31a4b-420c-4c34-bc9a-c81f696cc585';
  
  console.log(`   Using development webhook URL: ${devWebhookUrl}`);
  return devWebhookUrl;
};

async function setupWebhooks() {
  try {
    console.log('🔍 Looking for active tenants with Shopify credentials...');
    const tenants = await prisma.tenant.findMany({
      where: {
        shopifyAccessToken: { not: null },
        shopifyDomain: { not: null },
        isActive: true
      },
      select: {
        id: true,
        name: true,
        shopifyStoreName: true,
        shopifyDomain: true,
        shopifyAccessToken: true,
        webhookSecret: true
      }
    });

    console.log(`\nFound ${tenants.length} active tenant(s) with Shopify credentials.`);
    
    if (tenants.length === 0) {
      console.log('\n❌ No active tenants found with Shopify credentials.');
      console.log('Please create a tenant first with your Shopify store details.');
      return;
    }

    for (const tenant of tenants) {
      console.log(`\n🔧 Setting up webhooks for tenant: ${tenant.name} (${tenant.shopifyStoreName})`);
      
      const shopifyService = new ShopifyService(tenant);
      const webhookUrl = getWebhookUrl(tenant);
      
      console.log(`🌐 Webhook URL: ${webhookUrl}`);
      
      // Get existing webhooks
      let existingWebhooks = [];
      try {
        console.log('🔍 Fetching existing webhooks...');
        const response = await shopifyService.makeRequest('/webhooks.json');
        existingWebhooks = response.webhooks || [];
        console.log(`   Found ${existingWebhooks.length} existing webhook(s)`);
      } catch (error) {
        console.error(`❌ Error fetching webhooks for ${tenant.shopifyStoreName}:`);
        console.error(`   ${error.message}`);
        if (error.response) {
          console.error('   Response data:', error.response.data);
        }
        continue;
      }
      
      const existingTopics = existingWebhooks.map(w => w.topic);

      // Register missing webhooks
      console.log('\n🔄 Registering missing webhooks...');
      for (const topic of WEBHOOK_TOPICS) {
        if (existingTopics.includes(topic)) {
          console.log(`   ✅ Webhook already exists for ${topic}`);
          continue;
        }
        
        console.log(`   ➕ Registering webhook for ${topic}...`);
        if (!existingTopics.includes(topic)) {
          console.log(`Registering webhook for ${topic}...`);
          
          try {
            await shopifyService.makeRequest('/webhooks.json', 'POST', {
              webhook: {
                topic,
                address: webhookUrl,
                format: 'json'
              }
            });
            console.log(`✅ Registered webhook for ${topic}`);
          } catch (error) {
            console.error(`❌ Failed to register webhook for ${topic}:`, error.message);
          }
          
          // Add delay to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 500));
        } else {
          console.log(`ℹ️ Webhook already exists for ${topic}`);
        }
      }
    }
    
    console.log('🎉 Webhook setup completed!');
    process.exit(0);
  } catch (error) {
    console.error('Error setting up webhooks:', error);
    process.exit(1);
  }
}

// Run the setup
async function main() {
  try {
    await setupWebhooks();
  } catch (error) {
    console.error('Error in setup:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
