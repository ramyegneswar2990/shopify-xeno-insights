const crypto = require('crypto');
const prisma = require('../config/database');
const { processOrder } = require('../services/orderService');

// Verify Shopify webhook HMAC
const verifyWebhook = (req, secret) => {
  const hmac = req.get('x-shopify-hmac-sha256');
  const body = JSON.stringify(req.body);
  
  const hash = crypto
    .createHmac('sha256', secret)
    .update(body, 'utf8')
    .digest('base64');
    
  return hash === hmac;
};

// Handle incoming Shopify webhooks
const handleShopifyWebhook = async (req, res) => {
  console.log('Received webhook request');
  
  try {
    // For development: Log the webhook headers for debugging
    console.log('Webhook Headers:', {
      'x-shopify-topic': req.get('x-shopify-topic'),
      'x-shopify-hmac-sha256': req.get('x-shopify-hmac-sha256'),
      'x-shopify-shop-domain': req.get('x-shopify-shop-domain'),
      'x-shopify-webhook-id': req.get('x-shopify-webhook-id')
    });
    
    // Get the tenant from the request
    const shopDomain = req.get('x-shopify-shop-domain');
    if (!shopDomain) {
      console.error('No shop domain in webhook headers');
      return res.status(400).send('Missing shop domain');
    }

    // Find tenant by shop domain
    const tenant = await prisma.tenant.findFirst({
      where: { 
        shopifyDomain: shopDomain,
        isActive: true 
      }
    });

    if (!tenant) {
      console.error(`Tenant not found for shop domain: ${shopDomain}`);
      return res.status(404).send('Tenant not found');
    }
    
    console.log(`Processing webhook for tenant: ${tenant.name} (${tenant.shopifyDomain})`);

    // Verify webhook
    if (!verifyWebhook(req, tenant.webhookSecret)) {
      console.error('Invalid webhook signature');
      return res.status(401).send('Invalid webhook signature');
    }

    const topic = req.get('x-shopify-topic');
    const webhookId = req.get('x-shopify-webhook-id');

    // Log webhook for debugging
    console.log(`Received ${topic} webhook from ${shopDomain}`);

    // Handle different webhook topics
    console.log(`Processing webhook topic: ${topic}`);
    
    switch (topic) {
      case 'orders/create':
      case 'orders/updated':
        console.log('Processing order data:', JSON.stringify(req.body, null, 2));
        await processOrder(req.body, tenant.id);
        console.log('Order processed successfully');
        break;
      
      // Add more webhook handlers as needed
      
      default:
        console.log(`Unhandled webhook topic: ${topic}`);
    }

    res.status(200).send('Webhook received');
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).send('Error processing webhook');
  }
};

module.exports = {
  handleShopifyWebhook
};
