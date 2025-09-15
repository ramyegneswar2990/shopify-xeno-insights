const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAdmin } = require('../middleware/auth');
const prisma = require('../config/database');
const ShopifyService = require('../services/shopifyService');

const router = express.Router();

/**
 * @route   POST /api/shopify/sync/customers
 * @desc    Sync customers from Shopify
 * @access  Private (Admin only)
 */

router.post('/sync/customers', requireAdmin, asyncHandler(async (req, res) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.user.tenantId }
  });

  if (!tenant.accessToken) {
    return res.status(400).json({
      error: 'Store not connected',
      message: 'Please connect your Shopify store first'
    });
  }

  try {
    const shopifyService = new ShopifyService(tenant);
    const customerCount = await shopifyService.syncCustomers();

    // Update sync status
    await prisma.syncStatus.update({
      where: { tenantId: tenant.id },
      data: { 
        lastCustomerSync: new Date(),
        syncInProgress: false,
        lastSyncError: null
      }
    });

    res.json({
      message: 'Customers synced successfully',
      customerCount
    });

  } catch (error) {
    // Update sync status with error
    await prisma.syncStatus.update({
      where: { tenantId: tenant.id },
      data: { 
        syncInProgress: false,
        lastSyncError: error.message
      }
    });

    throw error;
  }
}));

/**
 * @route   POST /api/shopify/sync/products
 * @desc    Sync products from Shopify
 * @access  Private (Admin only)
 */
router.post('/sync/products', requireAdmin, asyncHandler(async (req, res) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.user.tenantId }
  });

  if (!tenant.accessToken) {
    return res.status(400).json({
      error: 'Store not connected',
      message: 'Please connect your Shopify store first'
    });
  }

  try {
    const shopifyService = new ShopifyService(tenant);
    const productCount = await shopifyService.syncProducts();

    // Update sync status
    await prisma.syncStatus.update({
      where: { tenantId: tenant.id },
      data: { 
        lastProductSync: new Date(),
        syncInProgress: false,
        lastSyncError: null
      }
    });

    res.json({
      message: 'Products synced successfully',
      productCount
    });

  } catch (error) {
    // Update sync status with error
    await prisma.syncStatus.update({
      where: { tenantId: tenant.id },
      data: { 
        syncInProgress: false,
        lastSyncError: error.message
      }
    });

    throw error;
  }
}));

/**
 * @route   POST /api/shopify/sync/orders
 * @desc    Sync orders from Shopify
 * @access  Private (Admin only)
 */
router.post('/sync/orders', requireAdmin, asyncHandler(async (req, res) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.user.tenantId }
  });

  if (!tenant.accessToken) {
    return res.status(400).json({
      error: 'Store not connected',
      message: 'Please connect your Shopify store first'
    });
  }

  try {
    const shopifyService = new ShopifyService(tenant);
    const orderCount = await shopifyService.syncOrders();

    // Update sync status
    await prisma.syncStatus.update({
      where: { tenantId: tenant.id },
      data: { 
        lastOrderSync: new Date(),
        syncInProgress: false,
        lastSyncError: null
      }
    });

    res.json({
      message: 'Orders synced successfully',
      orderCount
    });

  } catch (error) {
    // Update sync status with error
    await prisma.syncStatus.update({
      where: { tenantId: tenant.id },
      data: { 
        syncInProgress: false,
        lastSyncError: error.message
      }
    });

    throw error;
  }
}));

/**
 * @route   POST /api/shopify/sync/all
 * @desc    Sync all data from Shopify (customers, products, orders)
 * @access  Private (Admin only)
 */
router.post('/sync/all', requireAdmin, asyncHandler(async (req, res) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.user.tenantId }
  });

  if (!tenant.accessToken) {
    return res.status(400).json({
      error: 'Store not connected',
      message: 'Please connect your Shopify store first'
    });
  }

  try {
    // Update sync status to show sync in progress
    await prisma.syncStatus.update({
      where: { tenantId: tenant.id },
      data: { 
        syncInProgress: true,
        lastSyncError: null
      }
    });

    const shopifyService = new ShopifyService(tenant);
    const results = await shopifyService.syncAll();

    // Update sync status with completion
    await prisma.syncStatus.update({
      where: { tenantId: tenant.id },
      data: { 
        lastCustomerSync: new Date(),
        lastProductSync: new Date(),
        lastOrderSync: new Date(),
        syncInProgress: false,
        lastSyncError: null
      }
    });

    res.json({
      message: 'All data synced successfully',
      results
    });

  } catch (error) {
    // Update sync status with error
    await prisma.syncStatus.update({
      where: { tenantId: tenant.id },
      data: { 
        syncInProgress: false,
        lastSyncError: error.message
      }
    });

    throw error;
  }
}));

/**
 * @route   GET /api/shopify/store-info
 * @desc    Get Shopify store information
 * @access  Private
 */
router.get('/store-info', asyncHandler(async (req, res) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.user.tenantId }
  });

  if (!tenant.accessToken) {
    return res.status(400).json({
      error: 'Store not connected',
      message: 'Please connect your Shopify store first'
    });
  }

  try {
    const shopifyService = new ShopifyService(tenant);
    const shopInfo = await shopifyService.makeRequest('/shop.json');

    res.json({
      shop: shopInfo.shop
    });

  } catch (error) {
    console.error('Error fetching shop info:', error);
    throw error;
  }
}));

/**
 * @route   POST /api/shopify/webhooks/create
 * @desc    Create webhooks in Shopify store
 * @access  Private (Admin only)
 */
router.post('/webhooks/create', requireAdmin, asyncHandler(async (req, res) => {
  const { webhookUrl } = req.body;

  if (!webhookUrl) {
    return res.status(400).json({
      error: 'Webhook URL required',
      message: 'Please provide a webhook URL'
    });
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: req.user.tenantId }
  });

  if (!tenant.accessToken) {
    return res.status(400).json({
      error: 'Store not connected',
      message: 'Please connect your Shopify store first'
    });
  }

  try {
    const shopifyService = new ShopifyService(tenant);
    const webhooks = await shopifyService.createWebhooks(webhookUrl);

    res.json({
      message: 'Webhooks created successfully',
      webhooks: webhooks.map(webhook => ({
        id: webhook.id,
        topic: webhook.topic,
        address: webhook.address
      }))
    });

  } catch (error) {
    console.error('Error creating webhooks:', error);
    throw error;
  }
}));

/**
 * @route   GET /api/shopify/webhooks
 * @desc    Get existing webhooks from Shopify store
 * @access  Private
 */
router.get('/webhooks', asyncHandler(async (req, res) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.user.tenantId }
  });

  if (!tenant.accessToken) {
    return res.status(400).json({
      error: 'Store not connected',
      message: 'Please connect your Shopify store first'
    });
  }

  try {
    const shopifyService = new ShopifyService(tenant);
    const response = await shopifyService.makeRequest('/webhooks.json');

    res.json({
      webhooks: response.webhooks || []
    });

  } catch (error) {
    console.error('Error fetching webhooks:', error);
    throw error;
  }
}));

/**
 * @route   DELETE /api/shopify/webhooks/:webhookId
 * @desc    Delete webhook from Shopify store
 * @access  Private (Admin only)
 */
router.delete('/webhooks/:webhookId', requireAdmin, asyncHandler(async (req, res) => {
  const { webhookId } = req.params;

  const tenant = await prisma.tenant.findUnique({
    where: { id: req.user.tenantId }
  });

  if (!tenant.accessToken) {
    return res.status(400).json({
      error: 'Store not connected',
      message: 'Please connect your Shopify store first'
    });
  }

  try {
    const shopifyService = new ShopifyService(tenant);
    await shopifyService.makeRequest(`/webhooks/${webhookId}.json`, 'DELETE');

    res.json({
      message: 'Webhook deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting webhook:', error);
    throw error;
  }
}));

module.exports = router;
