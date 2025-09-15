const axios = require('axios');
const prisma = require('../config/database');

class ShopifyService {
  constructor(tenant) {
    this.tenant = tenant;
    this.baseURL = `https://${tenant.shopifyDomain}/admin/api/2023-10`;
    this.accessToken = tenant.accessToken;
    
    if (!this.accessToken) {
      throw new Error('Shopify access token is required');
    }

    this.headers = {
      'X-Shopify-Access-Token': this.accessToken,
      'Content-Type': 'application/json'
    };
  }

  /**
   * Make authenticated request to Shopify API
   */
  async makeRequest(endpoint, method = 'GET', data = null) {
    try {
      const config = {
        method,
        url: `${this.baseURL}${endpoint}`,
        headers: this.headers
      };

      if (data) {
        config.data = data;
      }

      const response = await axios(config);
      return response.data;
    } catch (error) {
      console.error(`Shopify API error for ${endpoint}:`, error.response?.data || error.message);
      throw new Error(`Shopify API error: ${error.response?.data?.errors || error.message}`);
    }
  }

  /**
   * Fetch and sync customers from Shopify
   */
  async syncCustomers(limit = 50) {
    let customers = [];
    let hasNextPage = true;
    let cursor = null;
    const batchSize = 100; // Max allowed by Shopify

    try {
      while (hasNextPage) {
        // Build the query with cursor-based pagination
        let query = `{
          customers(first: ${batchSize}${cursor ? `, after: "${cursor}"` : ''}) {
            pageInfo {
              hasNextPage
              endCursor
            }
            edges {
              node {
                id
                email
                firstName
                lastName
                phone
                ordersCount
                totalSpent
                acceptsMarketing
                tags
                addresses {
                  id
                  address1
                  address2
                  city
                  province
                  zip
                  country
                  phone
                }
                createdAt
                updatedAt
              }
            }
          }
        }`;

        const response = await this.makeRequest('/graphql.json', 'POST', { query });
        
        if (response.errors) {
          throw new Error(response.errors[0].message);
        }

        const { edges, pageInfo } = response.data.customers;
        const batchCustomers = edges.map(edge => edge.node);
        
        // Process and save customers in batch
        for (const customer of batchCustomers) {
          await this.upsertCustomer(customer);
        }

        customers = [...customers, ...batchCustomers];
        hasNextPage = pageInfo.hasNextPage;
        cursor = pageInfo.endCursor;

        // If we've reached the limit, break the loop
        if (customers.length >= limit) {
          break;
        }
      }
      do {
        let endpoint = `/customers.json?limit=${limit}`;
        if (nextPageInfo) {
          endpoint += `&page_info=${nextPageInfo}`;
        }

        const response = await this.makeRequest(endpoint);
        const batch = response.customers || [];
        customers = customers.concat(batch);

        // Extract next page info from Link header (simplified)
        nextPageInfo = null; // For now, just get first batch
      } while (nextPageInfo && customers.length < 1000); // Safety limit

      // Process and save customers
      for (const customerData of customers) {
        await this.processCustomer(customerData);
      }

      console.log(`Synced ${customers.length} customers for tenant ${this.tenant.id}`);
      return customers.length;

    } catch (error) {
      console.error('Error syncing customers:', error);
      throw error;
    }
  }

  /**
   * Process and save individual customer
   */
  async processCustomer(customerData) {
    try {
      const customerPayload = {
        shopifyCustomerId: customerData.id.toString(),
        email: customerData.email,
        firstName: customerData.first_name,
        lastName: customerData.last_name,
        phone: customerData.phone,
        acceptsMarketing: customerData.accepts_marketing || false,
        totalSpent: parseFloat(customerData.total_spent || 0),
        ordersCount: parseInt(customerData.orders_count || 0),
        state: customerData.state,
        note: customerData.note,
        tags: customerData.tags ? JSON.stringify(customerData.tags.split(', ')) : null,
        addresses: customerData.addresses ? JSON.stringify(customerData.addresses) : null,
        shopifyCreatedAt: customerData.created_at ? new Date(customerData.created_at) : null,
        shopifyUpdatedAt: customerData.updated_at ? new Date(customerData.updated_at) : null,
        tenantId: this.tenant.id
      };

      // Upsert customer
      await prisma.customer.upsert({
        where: {
          tenantId_shopifyCustomerId: {
            tenantId: this.tenant.id,
            shopifyCustomerId: customerData.id.toString()
          }
        },
        update: customerPayload,
        create: customerPayload
      });

    } catch (error) {
      console.error(`Error processing customer ${customerData.id}:`, error);
    }
  }

  /**
   * Fetch and sync products from Shopify
   */
  async syncProducts(limit = 50) {
    let products = [];
    let nextPageInfo = null;

    try {
      do {
        let endpoint = `/products.json?limit=${limit}`;
        if (nextPageInfo) {
          endpoint += `&page_info=${nextPageInfo}`;
        }

        const response = await this.makeRequest(endpoint);
        const batch = response.products || [];
        products = products.concat(batch);

        nextPageInfo = null; // For now, just get first batch
      } while (nextPageInfo && products.length < 1000); // Safety limit

      // Process and save products
      for (const productData of products) {
        await this.processProduct(productData);
      }

      console.log(`Synced ${products.length} products for tenant ${this.tenant.id}`);
      return products.length;

    } catch (error) {
      console.error('Error syncing products:', error);
      throw error;
    }
  }

  /**
   * Process and save individual product
   */
  async processProduct(productData) {
    try {
      const productPayload = {
        shopifyProductId: productData.id.toString(),
        title: productData.title,
        handle: productData.handle,
        bodyHtml: productData.body_html,
        vendor: productData.vendor,
        productType: productData.product_type,
        tags: productData.tags ? JSON.stringify(productData.tags.split(', ')) : null,
        status: productData.status,
        publishedScope: productData.published_scope,
        variants: productData.variants ? JSON.stringify(productData.variants) : null,
        options: productData.options ? JSON.stringify(productData.options) : null,
        images: productData.images ? JSON.stringify(productData.images) : null,
        shopifyCreatedAt: productData.created_at ? new Date(productData.created_at) : null,
        shopifyUpdatedAt: productData.updated_at ? new Date(productData.updated_at) : null,
        tenantId: this.tenant.id
      };

      // Upsert product
      await prisma.product.upsert({
        where: {
          tenantId_shopifyProductId: {
            tenantId: this.tenant.id,
            shopifyProductId: productData.id.toString()
          }
        },
        update: productPayload,
        create: productPayload
      });

    } catch (error) {
      console.error(`Error processing product ${productData.id}:`, error);
    }
  }

  /**
   * Fetch and sync orders from Shopify
   */
  async syncOrders(limit = 50, status = 'any') {
    let orders = [];
    let nextPageInfo = null;

    try {
      do {
        let endpoint = `/orders.json?limit=${limit}&status=${status}&financial_status=any&fulfillment_status=any`;
        if (nextPageInfo) {
          endpoint += `&page_info=${nextPageInfo}`;
        }

        const response = await this.makeRequest(endpoint);
        const batch = response.orders || [];
        orders = orders.concat(batch);

        nextPageInfo = null; // For now, just get first batch
      } while (nextPageInfo && orders.length < 1000); // Safety limit

      // Process and save orders
      for (const orderData of orders) {
        await this.processOrder(orderData);
      }

      console.log(`Synced ${orders.length} orders for tenant ${this.tenant.id}`);
      return orders.length;

    } catch (error) {
      console.error('Error syncing orders:', error);
      throw error;
    }
  }

  /**
   * Process and save individual order
   */
  async processOrder(orderData) {
    try {
      // Find customer if exists
      let customerId = null;
      if (orderData.customer && orderData.customer.id) {
        const customer = await prisma.customer.findFirst({
          where: {
            tenantId: this.tenant.id,
            shopifyCustomerId: orderData.customer.id.toString()
          }
        });
        customerId = customer?.id;
      }

      const orderPayload = {
        shopifyOrderId: orderData.id.toString(),
        orderNumber: orderData.order_number ? orderData.order_number.toString() : null,
        email: orderData.email,
        phone: orderData.phone,
        name: orderData.name,
        currency: orderData.currency || 'USD',
        currentSubtotalPrice: parseFloat(orderData.current_subtotal_price || 0),
        currentTotalPrice: parseFloat(orderData.current_total_price || 0),
        currentTotalTax: parseFloat(orderData.current_total_tax || 0),
        subtotalPrice: parseFloat(orderData.subtotal_price || 0),
        totalPrice: parseFloat(orderData.total_price || 0),
        totalTax: parseFloat(orderData.total_tax || 0),
        totalDiscounts: parseFloat(orderData.total_discounts || 0),
        financialStatus: orderData.financial_status,
        fulfillmentStatus: orderData.fulfillment_status,
        tags: orderData.tags ? JSON.stringify(orderData.tags.split(', ')) : null,
        note: orderData.note,
        billingAddress: orderData.billing_address ? JSON.stringify(orderData.billing_address) : null,
        shippingAddress: orderData.shipping_address ? JSON.stringify(orderData.shipping_address) : null,
        shippingLines: orderData.shipping_lines ? JSON.stringify(orderData.shipping_lines) : null,
        taxLines: orderData.tax_lines ? JSON.stringify(orderData.tax_lines) : null,
        discountCodes: orderData.discount_codes ? JSON.stringify(orderData.discount_codes) : null,
        processedAt: orderData.processed_at ? new Date(orderData.processed_at) : null,
        cancelledAt: orderData.cancelled_at ? new Date(orderData.cancelled_at) : null,
        closedAt: orderData.closed_at ? new Date(orderData.closed_at) : null,
        shopifyCreatedAt: orderData.created_at ? new Date(orderData.created_at) : null,
        shopifyUpdatedAt: orderData.updated_at ? new Date(orderData.updated_at) : null,
        tenantId: this.tenant.id,
        customerId
      };

      // Upsert order
      const order = await prisma.order.upsert({
        where: {
          tenantId_shopifyOrderId: {
            tenantId: this.tenant.id,
            shopifyOrderId: orderData.id.toString()
          }
        },
        update: orderPayload,
        create: orderPayload
      });

      // Process line items
      if (orderData.line_items && orderData.line_items.length > 0) {
        await this.processOrderItems(order.id, orderData.line_items);
      }

      // Update customer total spent if customer exists
      if (customerId) {
        await this.updateCustomerTotalSpent(customerId);
      }

    } catch (error) {
      console.error(`Error processing order ${orderData.id}:`, error);
    }
  }

  /**
   * Process order line items
   */
  async processOrderItems(orderId, lineItems) {
    try {
      // Delete existing order items
      await prisma.orderItem.deleteMany({
        where: { orderId }
      });

      // Create new order items
      for (const item of lineItems) {
        // Find product if exists
        let productId = null;
        if (item.product_id) {
          const product = await prisma.product.findFirst({
            where: {
              tenantId: this.tenant.id,
              shopifyProductId: item.product_id.toString()
            }
          });
          productId = product?.id;
        }

        const orderItemPayload = {
          shopifyLineItemId: item.id ? item.id.toString() : null,
          title: item.title || item.name,
          quantity: parseInt(item.quantity || 0),
          price: parseFloat(item.price || 0),
          totalDiscount: parseFloat(item.total_discount || 0),
          sku: item.sku,
          vendor: item.vendor,
          productExists: item.product_exists !== false,
          fulfillableQuantity: parseInt(item.fulfillable_quantity || 0),
          fulfillmentService: item.fulfillment_service,
          fulfillmentStatus: item.fulfillment_status,
          giftCard: item.gift_card === true,
          requiresShipping: item.requires_shipping !== false,
          taxable: item.taxable !== false,
          taxLines: item.tax_lines ? JSON.stringify(item.tax_lines) : null,
          properties: item.properties ? JSON.stringify(item.properties) : null,
          orderId,
          productId
        };

        await prisma.orderItem.create({
          data: orderItemPayload
        });
      }

    } catch (error) {
      console.error(`Error processing order items for order ${orderId}:`, error);
    }
  }

  /**
   * Update customer's total spent amount
   */
  async updateCustomerTotalSpent(customerId) {
    try {
      const result = await prisma.order.aggregate({
        where: {
          customerId,
          financialStatus: {
            in: ['paid', 'partially_paid']
          }
        },
        _sum: { totalPrice: true },
        _count: true
      });

      await prisma.customer.update({
        where: { id: customerId },
        data: {
          totalSpent: parseFloat(result._sum.totalPrice || 0),
          ordersCount: result._count
        }
      });

    } catch (error) {
      console.error(`Error updating customer total spent for ${customerId}:`, error);
    }
  }

  /**
   * Sync all data types
   */
  async syncAll() {
    const results = {};

    try {
      console.log(`Starting full sync for tenant ${this.tenant.id}`);

      results.customers = await this.syncCustomers();
      results.products = await this.syncProducts();
      results.orders = await this.syncOrders();

      console.log(`Full sync completed for tenant ${this.tenant.id}:`, results);
      return results;

    } catch (error) {
      console.error(`Full sync failed for tenant ${this.tenant.id}:`, error);
      throw error;
    }
  }

  /**
   * Create webhooks in Shopify store
   */
  async createWebhooks(webhookUrl) {
    const webhookTopics = [
      'orders/create',
      'orders/updated',
      'orders/paid',
      'orders/cancelled',
      'customers/create',
      'customers/update',
      'products/create',
      'products/update'
    ];

    const createdWebhooks = [];

    try {
      for (const topic of webhookTopics) {
        const webhookData = {
          webhook: {
            topic,
            address: `${webhookUrl}/api/webhooks/shopify`,
            format: 'json'
          }
        };

        const response = await this.makeRequest('/webhooks.json', 'POST', webhookData);
        createdWebhooks.push(response.webhook);
        console.log(`Created webhook for ${topic}`);
      }

      return createdWebhooks;

    } catch (error) {
      console.error('Error creating webhooks:', error);
      throw error;
    }
  }
}

module.exports = ShopifyService;
