require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

// Import routes
const authRoutes = require('./routes/auth');
const tenantRoutes = require('./routes/tenants');
const dashboardRoutes = require('./routes/dashboard');
const shopifyRoutes = require('./routes/shopify');
const webhookRoutes = require('./routes/webhookRoutes');
const orderRoutes = require('./routes/orders');

// Import middleware
const { errorHandler } = require('./middleware/errorHandler');
const { authenticateToken } = require('./middleware/auth');

const app = express();
const PORT = process.env.PORT || 5000;

// ------------------- Security middleware -------------------
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
}));

// ✅ CORS FIX
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000", // allow React app
  credentials: true                                           // allow cookies if needed
}));

// ------------------- Rate limiting -------------------
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP
  message: {
    error: 'Too many requests from this IP, please try again later.'
  }
});
app.use('/api', limiter);

// ------------------- Body parsing -------------------
// Parse application/json for regular requests
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Parse raw JSON for webhooks - must be before other routes
app.use('/api/webhooks', express.raw({ type: 'application/json' }));

// ------------------- Logging -------------------
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// ------------------- Health check -------------------
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    message: 'Shopify Xeno Insights Service is running',
    timestamp: new Date().toISOString(),
    env: process.env.NODE_ENV
  });
});

// ------------------- API Routes -------------------
app.use('/api/auth', authRoutes);
app.use('/api/tenants', authenticateToken, tenantRoutes);
app.use('/api/dashboard', authenticateToken, dashboardRoutes);
app.use('/api/shopify', authenticateToken, shopifyRoutes);
app.use('/api/orders', authenticateToken, orderRoutes);
app.use('/api/webhooks', webhookRoutes); // Webhook routes (no auth, but has HMAC verification)

// ------------------- Root -------------------
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to Shopify Xeno Insights Service',
    version: '1.0.0',
    documentation: '/api/docs',
    health: '/health'
  });
});

// ------------------- 404 Handler -------------------
app.use((req, res, next) => {
  res.status(404).json({
    error: 'Not Found',
    message: `Route ${req.originalUrl} not found`
  });
});

// ------------------- Global Error Handler -------------------
app.use(errorHandler);

// ------------------- Start Server -------------------
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  console.log(`🔗 Frontend URL: ${process.env.FRONTEND_URL}`);
  console.log(`💾 Database: ${process.env.DATABASE_URL ? 'Connected' : 'Not configured'}`);
});

module.exports = app;
