const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const prisma = require('../config/database');
const WebhookService = require('../services/webhookService');

const router = express.Router();

/**
 * Verify Shopify webhook signature
 */
const verifyShopifyWebhook = async (req, res, next) => {
  const hmac = req.get('X-Shopify-Hmac-Sha256');
  const shopDomain = req.get('X-Shopify-Shop-Domain');
  const topic = req.get('X-Shopify-Topic');
  
  if (!hmac || !shopDomain || !topic) {
    return res.status(401).json({ error: 'Unauthorized - Missing required headers' });
  }

  try {
    const tenant = await findTenantByDomain(shopDomain);
    if (!tenant) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    const webhookService = new WebhookService(tenant);
    
    // Verify webhook signature
    if (process.env.NODE_ENV !== 'development') {
      const rawBody = JSON.stringify(req.body);
      const isVerified = webhookService.verifyWebhook(rawBody, hmac);
      if (!isVerified) {
        return res.status(401).json({ error: 'Invalid webhook signature' });
      }
    }

    // Attach tenant to request for later use
    req.tenant = tenant;
    next();
  } catch (error) {
    console.error('Webhook verification error:', error);
    return res.status(500).json({ error: 'Webhook verification failed' });
  }
};

/**
 * Find tenant by shop domain
 */
const findTenantByDomain = async (shopDomain) => {
  return await prisma.tenant.findFirst({
    where: {
      OR: [
        { shopifyDomain: shopDomain },
        { shopifyStoreName: shopDomain }
      ]
    }
  });
};

/**
 * @route   POST /api/webhooks/shopify
 * @desc    Handle Shopify webhooks
 * @access  Public (webhook endpoint)
 */
router.post('/shopify', verifyShopifyWebhook, express.json({ verify: (req, res, buf) => {
  // Store raw body for signature verification
  req.rawBody = buf.toString();
}}), asyncHandler(async (req, res) => {
  const topic = req.get('X-Shopify-Topic');
  const shopDomain = req.get('X-Shopify-Shop-Domain');
  const webhookId = req.get('X-Shopify-Webhook-Id');
  
  try {
    const webhookService = new WebhookService(req.tenant);
    
    // Log webhook
    await prisma.webhookLog.create({
      data: {
        tenantId: req.tenant.id,
        webhookId,
        topic,
        shopDomain,
        payload: req.body,
        status: 'received'
      }
    });

    // Process webhook based on topic
    switch (topic) {
      case 'customers/create':
      case 'customers/update':
        await webhookService.handleCustomerCreate(req.body);
        break;
        
      case 'orders/create':
      case 'orders/updated':
        await webhookService.handleOrderCreate(req.body);
        break;
        
      default:
        console.log(`Unhandled webhook topic: ${topic}`);
    }

    // Update webhook log
    await prisma.webhookLog.update({
      where: { webhookId },
      data: { status: 'processed' }
    });

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error);
    
    // Log error
    if (webhookId) {
      await prisma.webhookLog.update({
        where: { webhookId },
        data: { 
          status: 'failed',
          error: error.message
        }
      });
    }
    
    res.status(500).json({ error: 'Webhook processing failed' });
  }
}));
router.post('/shopify', express.json(), verifyShopifyWebhook, asyncHandler(async (req, res) => {
  const topic = req.get('X-Shopify-Topic');
  const shopDomain = req.get('X-Shopify-Shop-Domain');
  const webhookPayload = req.body;

  console.log(`Received Shopify webhook: ${topic} from ${shopDomain}`);

  // Find tenant
  const tenant = await findTenantByDomain(shopDomain);
  if (!tenant) {
    console.warn(`Webhook received from unknown shop: ${shopDomain}`);
    return res.status(404).json({ error: 'Shop not found' });
  }

  try {
    // Log webhook
    await prisma.webhookLog.create({
      data: {
        webhookType: topic,
        payload: webhookPayload,
        tenantId: tenant.id
      }
    });

    // Process webhook based on topic
    await processWebhook(tenant, topic, webhookPayload);

    // Mark webhook as processed
    await prisma.webhookLog.updateMany({
      where: {
        tenantId: tenant.id,
        webhookType: topic,
        processed: false
      },
      data: {
        processed: true,
        processedAt: new Date()
      }
    });

    res.status(200).json({ message: 'Webhook processed successfully' });

  } catch (error) {
    console.error(`Error processing webhook ${topic}:`, error);

    // Log error in webhook log
    await prisma.webhookLog.updateMany({
      where: {
        tenantId: tenant.id,
        webhookType: topic,
        processed: false
      },
      data: {
        processed: true,
        error: error.message,
        processedAt: new Date()
      }
    });

    // Still return 200 to prevent Shopify from retrying
    res.status(200).json({ message: 'Webhook received with error' });
  }
}));

/**
 * Process webhook based on topic
 */
async function processWebhook(tenant, topic, payload) {
  const shopifyService = new ShopifyService(tenant);

  switch (topic) {
    case 'orders/create':
    case 'orders/updated':
    case 'orders/paid':
      await shopifyService.processOrder(payload);
      console.log(`Processed order webhook: ${payload.id}`);
      break;

    case 'orders/cancelled':
      await shopifyService.processOrder(payload);
      console.log(`Processed cancelled order webhook: ${payload.id}`);
      break;

    case 'customers/create':
    case 'customers/update':
      await shopifyService.processCustomer(payload);
      console.log(`Processed customer webhook: ${payload.id}`);
      break;

    case 'products/create':
    case 'products/update':
      await shopifyService.processProduct(payload);
      console.log(`Processed product webhook: ${payload.id}`);
      break;

    default:
      console.log(`Unhandled webhook topic: ${topic}`);
  }
}

/**
 * @route   GET /api/webhooks/logs
 * @desc    Get webhook logs for current tenant
 * @access  Private
 */
router.get('/logs', require('../middleware/auth').authenticateToken, asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [logs, totalLogs] = await Promise.all([
    prisma.webhookLog.findMany({
      where: { tenantId: req.user.tenantId },
      select: {
        id: true,
        webhookType: true,
        processed: true,
        error: true,
        processedAt: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: parseInt(limit)
    }),
    
    prisma.webhookLog.count({
      where: { tenantId: req.user.tenantId }
    })
  ]);

  const totalPages = Math.ceil(totalLogs / parseInt(limit));

  res.json({
    logs,
    pagination: {
      currentPage: parseInt(page),
      totalPages,
      totalLogs,
      hasMore: parseInt(page) < totalPages
    }
  });
}));

/**
 * @route   GET /api/webhooks/stats
 * @desc    Get webhook statistics for current tenant
 * @access  Private
 */
router.get('/stats', require('../middleware/auth').authenticateToken, asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId;

  // Get webhook stats for the last 30 days
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [totalWebhooks, successfulWebhooks, failedWebhooks, webhooksByType] = await Promise.all([
    // Total webhooks
    prisma.webhookLog.count({
      where: {
        tenantId,
        createdAt: { gte: thirtyDaysAgo }
      }
    }),
    
    // Successful webhooks
    prisma.webhookLog.count({
      where: {
        tenantId,
        processed: true,
        error: null,
        createdAt: { gte: thirtyDaysAgo }
      }
    }),
    
    // Failed webhooks
    prisma.webhookLog.count({
      where: {
        tenantId,
        error: { not: null },
        createdAt: { gte: thirtyDaysAgo }
      }
    }),
    
    // Webhooks by type
    prisma.webhookLog.groupBy({
      by: ['webhookType'],
      where: {
        tenantId,
        createdAt: { gte: thirtyDaysAgo }
      },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } }
    })
  ]);

  res.json({
    stats: {
      totalWebhooks,
      successfulWebhooks,
      failedWebhooks,
      successRate: totalWebhooks > 0 ? (successfulWebhooks / totalWebhooks) * 100 : 0,
      webhooksByType: webhooksByType.map(item => ({
        type: item.webhookType,
        count: item._count.id
      }))
    }
  });
}));

/**
 * @route   POST /api/webhooks/test
 * @desc    Test webhook endpoint (for development)
 * @access  Public
 */
router.post('/test', asyncHandler(async (req, res) => {
  const { type = 'test', data = {} } = req.body;

  console.log(`Test webhook received: ${type}`, data);

  res.json({
    message: 'Test webhook received successfully',
    type,
    timestamp: new Date().toISOString()
  });
}));

module.exports = router;
