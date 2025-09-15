const prisma = require('../config/database');

// Process and store order data from Shopify webhook
const processOrder = async (orderData, tenantId) => {
  try {
    const {
      id: shopifyOrderId,
      order_number: orderNumber,
      email,
      created_at: createdAt,
      updated_at: updatedAt,
      total_price: totalPrice,
      subtotal_price: subtotalPrice,
      total_tax: totalTax,
      currency,
      financial_status: financialStatus,
      fulfillment_status: fulfillmentStatus,
      line_items: lineItems = [],
      customer: customerData,
      billing_address: billingAddress,
      shipping_address: shippingAddress,
      note,
      tags,
      // Add other fields as needed
    } = orderData;

    // Process customer if exists
    let customerId = null;
    if (customerData?.id) {
      const customer = await prisma.customer.upsert({
        where: {
          tenantId_shopifyCustomerId: {
            tenantId,
            shopifyCustomerId: String(customerData.id)
          }
        },
        create: {
          shopifyCustomerId: String(customerData.id),
          email: customerData.email || null,
          firstName: customerData.first_name || null,
          lastName: customerData.last_name || null,
          phone: customerData.phone || null,
          acceptsMarketing: customerData.accepts_marketing || false,
          totalSpent: parseFloat(customerData.total_spent || 0),
          ordersCount: customerData.orders_count || 0,
          state: customerData.state || null,
          note: customerData.note || null,
          tags: customerData.tags ? JSON.stringify(customerData.tags) : null,
          addresses: customerData.addresses ? JSON.stringify(customerData.addresses) : null,
          tenant: { connect: { id: tenantId } }
        },
        update: {
          email: customerData.email || undefined,
          firstName: customerData.first_name || undefined,
          lastName: customerData.last_name || undefined,
          phone: customerData.phone || undefined,
          acceptsMarketing: customerData.accepts_marketing,
          totalSpent: parseFloat(customerData.total_spent || 0),
          ordersCount: customerData.orders_count,
          state: customerData.state || undefined,
          note: customerData.note || undefined,
          tags: customerData.tags ? JSON.stringify(customerData.tags) : undefined,
          addresses: customerData.addresses ? JSON.stringify(customerData.addresses) : undefined,
          updatedAt: new Date()
        }
      });
      customerId = customer.id;
    }

    // Process order
    const order = await prisma.order.upsert({
      where: {
        tenantId_shopifyOrderId: {
          tenantId,
          shopifyOrderId: String(shopifyOrderId)
        }
      },
      create: {
        shopifyOrderId: String(shopifyOrderId),
        orderNumber: orderNumber ? String(orderNumber) : null,
        email: email || null,
        totalPrice: parseFloat(totalPrice || 0),
        subtotalPrice: parseFloat(subtotalPrice || 0),
        totalTax: parseFloat(totalTax || 0),
        currency: currency || 'USD',
        financialStatus: financialStatus || null,
        fulfillmentStatus: fulfillmentStatus || null,
        billingAddress: billingAddress ? JSON.stringify(billingAddress) : null,
        shippingAddress: shippingAddress ? JSON.stringify(shippingAddress) : null,
        note: note || null,
        tags: tags || null,
        customer: customerId ? { connect: { id: customerId } } : undefined,
        tenant: { connect: { id: tenantId } },
        // Set dates from Shopify
        shopifyCreatedAt: createdAt ? new Date(createdAt) : new Date(),
        shopifyUpdatedAt: updatedAt ? new Date(updatedAt) : new Date()
      },
      update: {
        totalPrice: parseFloat(totalPrice || 0),
        subtotalPrice: parseFloat(subtotalPrice || 0),
        totalTax: parseFloat(totalTax || 0),
        financialStatus: financialStatus || undefined,
        fulfillmentStatus: fulfillmentStatus || undefined,
        billingAddress: billingAddress ? JSON.stringify(billingAddress) : undefined,
        shippingAddress: shippingAddress ? JSON.stringify(shippingAddress) : undefined,
        note: note || undefined,
        tags: tags || undefined,
        customer: customerId ? { connect: { id: customerId } } : undefined,
        shopifyUpdatedAt: updatedAt ? new Date(updatedAt) : new Date()
      },
      include: {
        customer: true
      }
    });

    // Process line items
    if (lineItems && lineItems.length > 0) {
      await Promise.all(
        lineItems.map(async (item) => {
          await prisma.orderItem.upsert({
            where: {
              tenantId_shopifyOrderItemId: {
                tenantId,
                shopifyOrderItemId: String(item.id)
              }
            },
            create: {
              shopifyOrderItemId: String(item.id),
              shopifyProductId: item.product_id ? String(item.product_id) : null,
              shopifyVariantId: item.variant_id ? String(item.variant_id) : null,
              title: item.title || 'Unknown Product',
              quantity: item.quantity || 0,
              price: parseFloat(item.price || 0),
              sku: item.sku || null,
              variantTitle: item.variant_title || null,
              vendor: item.vendor || null,
              requiresShipping: item.requires_shipping || false,
              taxable: item.taxable || false,
              taxLines: item.tax_lines ? JSON.stringify(item.tax_lines) : null,
              order: { connect: { id: order.id } },
              tenant: { connect: { id: tenantId } }
            },
            update: {
              title: item.title || 'Unknown Product',
              quantity: item.quantity || 0,
              price: parseFloat(item.price || 0),
              sku: item.sku || undefined,
              variantTitle: item.variant_title || undefined,
              vendor: item.vendor || undefined,
              requiresShipping: item.requires_shipping || false,
              taxable: item.taxable || false,
              taxLines: item.tax_lines ? JSON.stringify(item.tax_lines) : undefined
            }
          });
        })
      );
    }

    console.log(`Processed order ${orderNumber} (${shopifyOrderId})`);
    return order;
  } catch (error) {
    console.error('Error processing order:', error);
    throw error;
  }
};

// Get orders with optional filters
const getOrders = async (tenantId, filters = {}) => {
  const {
    limit = 50,
    offset = 0,
    status,
    fulfillmentStatus,
    customerId,
    startDate,
    endDate,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = filters;

  const where = {
    tenantId,
    ...(status && { financialStatus: status }),
    ...(fulfillmentStatus && { fulfillmentStatus }),
    ...(customerId && { customerId }),
    ...((startDate || endDate) && {
      createdAt: {
        ...(startDate && { gte: new Date(startDate) }),
        ...(endDate && { lte: new Date(endDate) })
      }
    })
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        customer: true,
        items: true
      },
      orderBy: {
        [sortBy]: sortOrder
      },
      take: parseInt(limit, 10),
      skip: parseInt(offset, 10)
    }),
    prisma.order.count({ where })
  ]);

  return {
    data: orders,
    pagination: {
      total,
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10),
      hasMore: parseInt(offset, 10) + orders.length < total
    }
  };
};

// Get order by ID
const getOrderById = async (tenantId, orderId) => {
  return prisma.order.findUnique({
    where: {
      id: orderId,
      tenantId
    },
    include: {
      customer: true,
      items: true
    }
  });
};

// Get order by Shopify ID
const getOrderByShopifyId = async (tenantId, shopifyOrderId) => {
  return prisma.order.findFirst({
    where: {
      shopifyOrderId: String(shopifyOrderId),
      tenantId
    },
    include: {
      customer: true,
      items: true
    }
  });
};

module.exports = {
  processOrder,
  getOrders,
  getOrderById,
  getOrderByShopifyId
};
