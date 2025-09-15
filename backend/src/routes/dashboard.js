const express = require('express');
const { asyncHandler } = require('../middleware/errorHandler');
const prisma = require('../config/database');

const router = express.Router();

/**
 * @route   GET /api/dashboard/overview
 * @desc    Get dashboard overview metrics
 * @access  Private
 */
router.get('/overview', asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId;

  // Get counts and basic metrics
  const [
    customerCount,
    productCount,
    orderCount,
    totalRevenue,
    monthlyOrders,
    weeklyOrders
  ] = await Promise.all([
    // Total customers
    prisma.customer.count({
      where: { tenantId }
    }),
    
    // Total products
    prisma.product.count({
      where: { tenantId }
    }),
    
    // Total orders
    prisma.order.count({
      where: { tenantId }
    }),
    
    // Total revenue
    prisma.order.aggregate({
      where: { tenantId },
      _sum: { totalPrice: true }
    }),
    
    // Monthly orders (last 30 days)
    prisma.order.count({
      where: {
        tenantId,
        createdAt: {
          gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        }
      }
    }),
    
    // Weekly orders (last 7 days)
    prisma.order.count({
      where: {
        tenantId,
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
        }
      }
    })
  ]);

  res.json({
    overview: {
      totalCustomers: customerCount,
      totalProducts: productCount,
      totalOrders: orderCount,
      totalRevenue: totalRevenue._sum.totalPrice || 0,
      monthlyOrders,
      weeklyOrders
    }
  });
}));

/**
 * @route   GET /api/dashboard/orders
 * @desc    Get orders with filtering and pagination
 * @access  Private
 */
router.get('/orders', asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId;
  const {
    startDate,
    endDate,
    status,
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = req.query;

  // Build where clause
  const where = { tenantId };
  
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }
  
  if (status) {
    where.financialStatus = status;
  }

  // Calculate pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const take = parseInt(limit);

  // Get orders and total count
  const [orders, totalOrders] = await Promise.all([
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
        orderItems: {
          select: {
            id: true,
            title: true,
            quantity: true,
            price: true
          }
        }
      },
      orderBy: {
        [sortBy]: sortOrder
      },
      skip,
      take
    }),
    
    prisma.order.count({ where })
  ]);

  const totalPages = Math.ceil(totalOrders / take);

  res.json({
    orders,
    pagination: {
      currentPage: parseInt(page),
      totalPages,
      totalOrders,
      hasMore: parseInt(page) < totalPages
    }
  });
}));

/**
 * @route   GET /api/dashboard/orders/chart
 * @desc    Get orders data for charts (daily/monthly breakdown)
 * @access  Private
 */
router.get('/orders/chart', asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId;
  const { 
    period = '30d', // '7d', '30d', '90d', '1y'
    groupBy = 'day' // 'day', 'week', 'month'
  } = req.query;

  // Calculate date range
  const now = new Date();
  let startDate;
  
  switch (period) {
    case '7d':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case '90d':
      startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case '1y':
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
      break;
    default:
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }

  // Get orders within date range
  const orders = await prisma.order.findMany({
    where: {
      tenantId,
      createdAt: {
        gte: startDate,
        lte: now
      }
    },
    select: {
      createdAt: true,
      totalPrice: true,
      financialStatus: true
    },
    orderBy: {
      createdAt: 'asc'
    }
  });

  // Group orders by date
  const groupedData = {};
  
  orders.forEach(order => {
    let key;
    const date = new Date(order.createdAt);
    
    if (groupBy === 'day') {
      key = date.toISOString().split('T')[0]; // YYYY-MM-DD
    } else if (groupBy === 'week') {
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      key = weekStart.toISOString().split('T')[0];
    } else if (groupBy === 'month') {
      key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    }
    
    if (!groupedData[key]) {
      groupedData[key] = {
        date: key,
        orders: 0,
        revenue: 0
      };
    }
    
    groupedData[key].orders += 1;
    groupedData[key].revenue += parseFloat(order.totalPrice || 0);
  });

  // Convert to array and sort
  const chartData = Object.values(groupedData).sort((a, b) => 
    new Date(a.date) - new Date(b.date)
  );

  res.json({
    chartData,
    period,
    groupBy
  });
}));

/**
 * @route   GET /api/dashboard/customers/top
 * @desc    Get top customers by spend
 * @access  Private
 */
router.get('/customers/top', asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId;
  const { limit = 5 } = req.query;

  const topCustomers = await prisma.customer.findMany({
    where: { tenantId },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      totalSpent: true,
      ordersCount: true,
      createdAt: true
    },
    orderBy: {
      totalSpent: 'desc'
    },
    take: parseInt(limit)
  });

  res.json({
    topCustomers
  });
}));

/**
 * @route   GET /api/dashboard/products/top
 * @desc    Get top products by sales
 * @access  Private
 */
router.get('/products/top', asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId;
  const { limit = 10 } = req.query;

  // Get top products by total quantity sold
  const topProducts = await prisma.$queryRaw`
    SELECT 
      p.id,
      p.title,
      p.vendor,
      p.productType,
      SUM(oi.quantity) as totalQuantitySold,
      SUM(oi.quantity * oi.price) as totalRevenue,
      COUNT(DISTINCT o.id) as orderCount
    FROM products p
    LEFT JOIN order_items oi ON p.id = oi.productId
    LEFT JOIN orders o ON oi.orderId = o.id
    WHERE p.tenantId = ${tenantId}
    GROUP BY p.id, p.title, p.vendor, p.productType
    ORDER BY totalQuantitySold DESC
    LIMIT ${parseInt(limit)}
  `;

  res.json({
    topProducts: topProducts.map(product => ({
      ...product,
      totalQuantitySold: parseInt(product.totalQuantitySold || 0),
      totalRevenue: parseFloat(product.totalRevenue || 0),
      orderCount: parseInt(product.orderCount || 0)
    }))
  });
}));

/**
 * @route   GET /api/dashboard/analytics/revenue
 * @desc    Get revenue analytics with trends
 * @access  Private
 */
router.get('/analytics/revenue', asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId;
  const { period = '30d' } = req.query;

  // Calculate date ranges for comparison
  const now = new Date();
  let days;
  
  switch (period) {
    case '7d': days = 7; break;
    case '30d': days = 30; break;
    case '90d': days = 90; break;
    default: days = 30;
  }
  
  const currentPeriodStart = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const previousPeriodStart = new Date(currentPeriodStart.getTime() - days * 24 * 60 * 60 * 1000);

  // Get revenue for current and previous periods
  const [currentRevenue, previousRevenue] = await Promise.all([
    prisma.order.aggregate({
      where: {
        tenantId,
        createdAt: {
          gte: currentPeriodStart,
          lte: now
        }
      },
      _sum: { totalPrice: true },
      _count: true
    }),
    
    prisma.order.aggregate({
      where: {
        tenantId,
        createdAt: {
          gte: previousPeriodStart,
          lt: currentPeriodStart
        }
      },
      _sum: { totalPrice: true },
      _count: true
    })
  ]);

  const currentTotal = parseFloat(currentRevenue._sum.totalPrice || 0);
  const previousTotal = parseFloat(previousRevenue._sum.totalPrice || 0);
  
  // Calculate percentage change
  const revenueChange = previousTotal > 0 
    ? ((currentTotal - previousTotal) / previousTotal) * 100 
    : 0;

  const orderChange = previousRevenue._count > 0
    ? ((currentRevenue._count - previousRevenue._count) / previousRevenue._count) * 100
    : 0;

  res.json({
    analytics: {
      currentPeriod: {
        revenue: currentTotal,
        orders: currentRevenue._count,
        averageOrderValue: currentRevenue._count > 0 ? currentTotal / currentRevenue._count : 0
      },
      previousPeriod: {
        revenue: previousTotal,
        orders: previousRevenue._count,
        averageOrderValue: previousRevenue._count > 0 ? previousTotal / previousRevenue._count : 0
      },
      trends: {
        revenueChange: Math.round(revenueChange * 100) / 100,
        orderChange: Math.round(orderChange * 100) / 100
      },
      period
    }
  });
}));

/**
 * @route   GET /api/dashboard/customers/analytics
 * @desc    Get customer analytics
 * @access  Private
 */
router.get('/customers/analytics', asyncHandler(async (req, res) => {
  const tenantId = req.user.tenantId;

  const [
    totalCustomers,
    newCustomersThisMonth,
    customersByOrderCount,
    avgOrderValue
  ] = await Promise.all([
    // Total customers
    prisma.customer.count({
      where: { tenantId }
    }),
    
    // New customers this month
    prisma.customer.count({
      where: {
        tenantId,
        createdAt: {
          gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1)
        }
      }
    }),
    
    // Customer distribution by order count
    prisma.customer.groupBy({
      by: ['ordersCount'],
      where: { tenantId },
      _count: true,
      orderBy: { ordersCount: 'asc' }
    }),
    
    // Average order value
    prisma.order.aggregate({
      where: { tenantId },
      _avg: { totalPrice: true }
    })
  ]);

  res.json({
    customerAnalytics: {
      totalCustomers,
      newCustomersThisMonth,
      averageOrderValue: parseFloat(avgOrderValue._avg.totalPrice || 0),
      orderDistribution: customersByOrderCount.map(item => ({
        orderCount: item.ordersCount,
        customerCount: item._count
      }))
    }
  });
}));

module.exports = router;
