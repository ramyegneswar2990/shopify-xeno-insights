const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const { requireAdmin, verifyTenantAccess } = require('../middleware/auth');
const prisma = require('../config/database');

const router = express.Router();

/**
 * @route   GET /api/tenants/current
 * @desc    Get current tenant information
 * @access  Private
 */
router.get('/current', asyncHandler(async (req, res) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.user.tenantId },
    include: {
      _count: {
        select: {
          users: true,
          customers: true,
          products: true,
          orders: true
        }
      }
    }
  });

  if (!tenant) {
    return res.status(404).json({
      error: 'Tenant not found',
      message: 'Current tenant could not be found'
    });
  }

  res.json({
    tenant
  });
}));

/**
 * @route   PUT /api/tenants/current
 * @desc    Update current tenant information
 * @access  Private (Admin only)
 */
router.put('/current', requireAdmin, asyncHandler(async (req, res) => {
  const {
    name,
    shopifyApiKey,
    shopifyApiSecret,
    webhookSecret,
    plan
  } = req.body;

  const updateData = {};
  
  if (name) updateData.name = name;
  if (shopifyApiKey) updateData.shopifyApiKey = shopifyApiKey;
  if (shopifyApiSecret) updateData.shopifyApiSecret = shopifyApiSecret;
  if (webhookSecret) updateData.webhookSecret = webhookSecret;
  if (plan && ['free', 'pro', 'enterprise'].includes(plan)) {
    updateData.plan = plan;
  }

  const tenant = await prisma.tenant.update({
    where: { id: req.user.tenantId },
    data: updateData
  });

  res.json({
    message: 'Tenant updated successfully',
    tenant
  });
}));

/**
 * @route   POST /api/tenants/shopify/connect
 * @desc    Connect Shopify store (save API credentials)
 * @access  Private (Admin only)
 */
router.post('/shopify/connect', requireAdmin, asyncHandler(async (req, res) => {
  const {
    shopifyApiKey,
    shopifyApiSecret,
    accessToken,
    shopifyDomain
  } = req.body;

  if (!shopifyApiKey || !shopifyApiSecret || !accessToken) {
    return res.status(400).json({
      error: 'Missing required fields',
      message: 'Shopify API key, secret, and access token are required'
    });
  }

  // Update tenant with Shopify credentials
  const tenant = await prisma.tenant.update({
    where: { id: req.user.tenantId },
    data: {
      shopifyApiKey,
      shopifyApiSecret,
      accessToken,
      ...(shopifyDomain && { shopifyDomain })
    }
  });

  res.json({
    message: 'Shopify store connected successfully',
    tenant: {
      id: tenant.id,
      name: tenant.name,
      shopifyStoreName: tenant.shopifyStoreName,
      shopifyDomain: tenant.shopifyDomain,
      isConnected: !!tenant.accessToken
    }
  });
}));

/**
 * @route   DELETE /api/tenants/shopify/disconnect
 * @desc    Disconnect Shopify store
 * @access  Private (Admin only)
 */
router.delete('/shopify/disconnect', requireAdmin, asyncHandler(async (req, res) => {
  await prisma.tenant.update({
    where: { id: req.user.tenantId },
    data: {
      shopifyApiKey: null,
      shopifyApiSecret: null,
      accessToken: null,
      webhookSecret: null
    }
  });

  res.json({
    message: 'Shopify store disconnected successfully'
  });
}));

/**
 * @route   GET /api/tenants/sync-status
 * @desc    Get data synchronization status
 * @access  Private
 */
router.get('/sync-status', asyncHandler(async (req, res) => {
  const syncStatus = await prisma.syncStatus.findUnique({
    where: { tenantId: req.user.tenantId }
  });

  if (!syncStatus) {
    // Create sync status if it doesn't exist
    const newSyncStatus = await prisma.syncStatus.create({
      data: { tenantId: req.user.tenantId }
    });
    return res.json({ syncStatus: newSyncStatus });
  }

  res.json({ syncStatus });
}));

/**
 * @route   POST /api/tenants/sync/trigger
 * @desc    Trigger manual data synchronization
 * @access  Private (Admin only)
 */
router.post('/sync/trigger', requireAdmin, asyncHandler(async (req, res) => {
  const { syncType } = req.body; // 'customers', 'products', 'orders', 'all'

  // Check if sync is already in progress
  const syncStatus = await prisma.syncStatus.findUnique({
    where: { tenantId: req.user.tenantId }
  });

  if (syncStatus?.syncInProgress) {
    return res.status(409).json({
      error: 'Sync in progress',
      message: 'A synchronization is already in progress'
    });
  }

  // Update sync status to indicate sync in progress
  await prisma.syncStatus.update({
    where: { tenantId: req.user.tenantId },
    data: { 
      syncInProgress: true,
      lastSyncError: null
    }
  });

  // TODO: Implement actual sync logic here
  // For now, we'll simulate a sync operation
  setTimeout(async () => {
    try {
      const updateData = {
        syncInProgress: false,
        updatedAt: new Date()
      };

      if (syncType === 'customers' || syncType === 'all') {
        updateData.lastCustomerSync = new Date();
      }
      if (syncType === 'products' || syncType === 'all') {
        updateData.lastProductSync = new Date();
      }
      if (syncType === 'orders' || syncType === 'all') {
        updateData.lastOrderSync = new Date();
      }

      await prisma.syncStatus.update({
        where: { tenantId: req.user.tenantId },
        data: updateData
      });

      console.log(`Sync completed for tenant ${req.user.tenantId}`);
    } catch (error) {
      await prisma.syncStatus.update({
        where: { tenantId: req.user.tenantId },
        data: { 
          syncInProgress: false,
          lastSyncError: error.message
        }
      });
      console.error(`Sync failed for tenant ${req.user.tenantId}:`, error);
    }
  }, 5000); // Simulate 5 second sync

  res.json({
    message: 'Synchronization started',
    syncType: syncType || 'all'
  });
}));

/**
 * @route   GET /api/tenants/users
 * @desc    Get all users in current tenant
 * @access  Private (Admin only)
 */
router.get('/users', requireAdmin, asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    where: { tenantId: req.user.tenantId },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true
    },
    orderBy: { createdAt: 'desc' }
  });

  res.json({ users });
}));

/**
 * @route   PUT /api/tenants/users/:userId
 * @desc    Update user in current tenant
 * @access  Private (Admin only)
 */
router.put('/users/:userId', requireAdmin, asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { firstName, lastName, role, isActive } = req.body;

  // Verify user belongs to current tenant
  const user = await prisma.user.findFirst({
    where: { 
      id: userId,
      tenantId: req.user.tenantId 
    }
  });

  if (!user) {
    return res.status(404).json({
      error: 'User not found',
      message: 'User not found in current tenant'
    });
  }

  const updateData = {};
  if (firstName !== undefined) updateData.firstName = firstName;
  if (lastName !== undefined) updateData.lastName = lastName;
  if (role && ['admin', 'user'].includes(role)) updateData.role = role;
  if (isActive !== undefined) updateData.isActive = isActive;

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true
    }
  });

  res.json({
    message: 'User updated successfully',
    user: updatedUser
  });
}));

module.exports = router;
