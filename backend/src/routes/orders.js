const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const prisma = require('../config/database');

const router = express.Router();

/**
 * @route   GET /api/orders
 * @desc    Get orders with optional filtering and pagination
 * @access  Private
 */
router.get('/', asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId;
  const { 
    page = 1, 
    limit = 10, 
    status,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  // Build where clause
  const where = { tenantId };
  if (status) {
    where.status = status;
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        orderItems: true
      },
      orderBy: {
        [sortBy]: sortOrder
      },
      skip,
      take: limitNum
    }),
    prisma.order.count({ where })
  ]);

  res.json({
    items: orders,
    total,
    page: pageNum,
    totalPages: Math.ceil(total / limitNum)
  });
}));

/**
 * @route   GET /api/orders/:id
 * @desc    Get order by ID
 * @access  Private
 */
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const tenantId = req.user.tenantId;

  const order = await prisma.order.findUnique({
    where: { 
      id_tenantId: {
        id,
        tenantId
      } 
    },
    include: {
      customer: true,
      orderItems: true
    }
  });

  if (!order) {
    return res.status(404).json({ error: 'Order not found' });
  }

  res.json(order);
}));

module.exports = router;
