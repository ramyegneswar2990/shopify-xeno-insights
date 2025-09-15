const crypto = require('crypto');
const prisma = require('../config/database');
const ShopifyService = require('./shopifyService');

class WebhookService {
  constructor(tenant) {
    this.tenant = tenant;
    this.shopifyService = new ShopifyService(tenant);
  }

  verifyWebhook(webhookBody, hmacHeader) {
    if (!hmacHeader) return false;
    
    const message = JSON.stringify(webhookBody);
    const generatedHash = crypto
      .createHmac('sha256', this.tenant.shopifyApiSecret)
      .update(message)
      .digest('base64');
      
    return crypto.timingSafeEqual(
      Buffer.from(generatedHash),
      Buffer.from(hmacHeader)
    );
  }

  async handleCustomerCreate(webhook) {
    const customerData = webhook;
    
    await prisma.customer.upsert({
      where: { 
        tenantId_shopifyCustomerId: {
          tenantId: this.tenant.id,
          shopifyCustomerId: String(customerData.id)
        }
      },
      update: this.mapCustomerData(customerData),
      create: {
        ...this.mapCustomerData(customerData),
        tenantId: this.tenant.id,
        shopifyCustomerId: String(customerData.id)
      }
    });
  }

  async handleOrderCreate(webhook) {
    const orderData = webhook;
    
    await prisma.$transaction([
      // Create or update order
      prisma.order.upsert({
        where: {
          tenantId_shopifyOrderId: {
            tenantId: this.tenant.id,
            shopifyOrderId: String(orderData.id)
          }
        },
        update: this.mapOrderData(orderData),
        create: {
          ...this.mapOrderData(orderData),
          tenantId: this.tenant.id,
          shopifyOrderId: String(orderData.id),
          customerId: orderData.customer ? 
            (await this.getOrCreateCustomer(orderData.customer)).id : null,
          lineItems: {
            create: orderData.line_items?.map(item => ({
              ...this.mapLineItemData(item),
              tenantId: this.tenant.id
            })) || []
          }
        }
      })
    ]);
  }

  async getOrCreateCustomer(shopifyCustomer) {
    return prisma.customer.upsert({
      where: {
        tenantId_shopifyCustomerId: {
          tenantId: this.tenant.id,
          shopifyCustomerId: String(shopifyCustomer.id)
        }
      },
      update: this.mapCustomerData(shopifyCustomer),
      create: {
        ...this.mapCustomerData(shopifyCustomer),
        tenantId: this.tenant.id,
        shopifyCustomerId: String(shopifyCustomer.id)
      }
    });
  }

  mapCustomerData(customer) {
    return {
      email: customer.email || null,
      firstName: customer.first_name || null,
      lastName: customer.last_name || null,
      phone: customer.phone || null,
      acceptsMarketing: customer.accepts_marketing || false,
      totalSpent: customer.total_spent ? parseFloat(customer.total_spent) : 0,
      ordersCount: customer.orders_count || 0,
      state: customer.state || null,
      note: customer.note || null,
      tags: customer.tags ? customer.tags.split(', ') : null,
      addresses: customer.addresses || [],
      shopifyCreatedAt: customer.created_at ? new Date(customer.created_at) : null,
      shopifyUpdatedAt: customer.updated_at ? new Date(customer.updated_at) : null
    };
  }

  mapOrderData(order) {
    return {
      orderNumber: order.order_number || null,
      email: order.email || null,
      phone: order.phone || null,
      currency: order.currency || 'USD',
      subtotalPrice: order.subtotal_price ? parseFloat(order.subtotal_price) : 0,
      totalPrice: order.total_price ? parseFloat(order.total_price) : 0,
      totalTax: order.total_tax ? parseFloat(order.total_tax) : 0,
      financialStatus: order.financial_status || null,
      fulfillmentStatus: order.fulfillment_status || null,
      status: order.status || null,
      shippingAddress: order.shipping_address || null,
      billingAddress: order.billing_address || null,
      note: order.note || null,
      tags: order.tags ? order.tags.split(', ') : null,
      shopifyCreatedAt: order.created_at ? new Date(order.created_at) : null,
      shopifyUpdatedAt: order.updated_at ? new Date(order.updated_at) : null,
      processedAt: order.processed_at ? new Date(order.processed_at) : null
    };
  }

  mapLineItemData(item) {
    return {
      shopifyLineItemId: String(item.id),
      productId: item.product_id ? String(item.product_id) : null,
      variantId: item.variant_id ? String(item.variant_id) : null,
      title: item.title || null,
      quantity: item.quantity || 0,
      price: item.price ? parseFloat(item.price) : 0,
      totalDiscount: item.total_discount ? parseFloat(item.total_discount) : 0,
      sku: item.sku || null,
      variantTitle: item.variant_title || null,
      vendor: item.vendor || null,
      requiresShipping: item.requires_shipping || false,
      taxable: item.taxable || false,
      giftCard: item.gift_card || false,
      properties: item.properties || null
    };
  }
}

module.exports = WebhookService;
