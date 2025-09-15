const axios = require('axios');
const crypto = require('crypto');

// Configuration - Update these values
const SHOPIFY_SHOP_DOMAIN = 'stylenova.myshopify.com'; // Replace with your store domain
const WEBHOOK_SECRET = 'your_webhook_secret'; // Replace with your webhook secret from .env
const LOCAL_WEBHOOK_URL = 'http://localhost:5000/api/webhooks/shopify'; // Update port if different

// Sample order data (simplified)
const orderData = {
  id: 1234567890,
  order_number: 1001,
  email: 'customer@example.com',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
  total_price: '100.00',
  subtotal_price: '90.00',
  total_tax: '10.00',
  currency: 'USD',
  financial_status: 'paid',
  fulfillment_status: null,
  line_items: [
    {
      id: 12345678,
      title: 'Sample Product',
      price: '90.00',
      quantity: 1,
      sku: 'SP-001',
      product_id: 12345,
      variant_id: 123456
    }
  ],
  customer: {
    id: 987654321,
    email: 'customer@example.com',
    first_name: 'John',
    last_name: 'Doe',
    phone: '+1234567890',
    accepts_marketing: true,
    total_spent: '100.00',
    orders_count: 1,
    state: 'enabled',
    tags: 'vip, newsletter'
  },
  billing_address: {
    first_name: 'John',
    last_name: 'Doe',
    address1: '123 Main St',
    city: 'New York',
    province: 'NY',
    zip: '10001',
    country: 'United States',
    phone: '+1234567890',
    country_code: 'US'
  },
  shipping_address: {
    first_name: 'John',
    last_name: 'Doe',
    address1: '123 Main St',
    city: 'New York',
    province: 'NY',
    zip: '10001',
    country: 'United States',
    phone: '+1234567890',
    country_code: 'US'
  },
  note: 'Test order',
  tags: 'test, webhook',
  // Add other fields as needed
};

// Create HMAC signature
function createHmac(secret, data) {
  return crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(data), 'utf8')
    .digest('base64');
}

async function testWebhook() {
  try {
    const hmac = createHmac(WEBHOOK_SECRET, orderData);
    
    const response = await axios.post(
      LOCAL_WEBHOOK_URL,
      orderData,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Topic': 'orders/create',
          'X-Shopify-Hmac-Sha256': hmac,
          'X-Shopify-Shop-Domain': SHOPIFY_SHOP_DOMAIN,
          'X-Shopify-Webhook-Id': '1234567890',
          'X-Shopify-API-Version': '2023-10',
        },
      }
    );

    console.log('Webhook test successful!');
    console.log('Status:', response.status);
    console.log('Response:', response.data);
  } catch (error) {
    console.error('Error testing webhook:');
    if (error.response) {
      console.error('Status:', error.response.status);
      console.error('Data:', error.response.data);
      console.error('Headers:', error.response.headers);
    } else if (error.request) {
      console.error('No response received:', error.request);
    } else {
      console.error('Error:', error.message);
    }
  }
}

testWebhook();
