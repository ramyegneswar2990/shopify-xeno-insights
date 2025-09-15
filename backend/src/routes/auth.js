const express = require('express');
const bcrypt = require('bcryptjs');
const { generateToken, generateRefreshToken } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');
const prisma = require('../config/database');

const router = express.Router();

/**
 * @route   POST /api/auth/register
 * @desc    Register new user with tenant
 * @access  Public
 */
router.post('/register', asyncHandler(async (req, res) => {
  const {
    email,
    password,
    firstName,
    lastName,
    tenantName,
    shopifyStoreName,
    shopifyDomain
  } = req.body;

  // Validation
  if (!email || !password || !tenantName || !shopifyStoreName || !shopifyDomain) {
    return res.status(400).json({
      error: 'Missing required fields',
      message: 'Email, password, tenant name, Shopify store name, and domain are required'
    });
  }

  if (password.length < 6) {
    return res.status(400).json({
      error: 'Invalid password',
      message: 'Password must be at least 6 characters long'
    });
  }

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email }
  });

  if (existingUser) {
    return res.status(409).json({
      error: 'User already exists',
      message: 'A user with this email already exists'
    });
  }

  // Check if tenant already exists
  const existingTenant = await prisma.tenant.findFirst({
    where: {
      OR: [
        { shopifyStoreName },
        { shopifyDomain }
      ]
    }
  });

  if (existingTenant) {
    return res.status(409).json({
      error: 'Store already registered',
      message: 'This Shopify store is already registered'
    });
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(password, 12);

  try {
    // Create tenant and user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create tenant
      const tenant = await tx.tenant.create({
        data: {
          name: tenantName,
          shopifyStoreName,
          shopifyDomain,
          plan: 'free'
        }
      });

      // Create user
      const user = await tx.user.create({
        data: {
          email,
          password: hashedPassword,
          firstName,
          lastName,
          role: 'admin', // First user is admin
          tenantId: tenant.id
        },
        include: {
          tenant: true
        }
      });

      // Create sync status record
      await tx.syncStatus.create({
        data: {
          tenantId: tenant.id
        }
      });

      return user;
    });

    // Generate tokens
    const accessToken = generateToken(result);
    const refreshToken = generateRefreshToken(result);

    // Remove password from response
    const { password: _, ...userWithoutPassword } = result;

    res.status(201).json({
      message: 'Registration successful',
      user: userWithoutPassword,
      accessToken,
      refreshToken
    });

  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
}));

/**
 * @route   POST /api/auth/login
 * @desc    Login user
 * @access  Public
 */
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Validation
  if (!email || !password) {
    return res.status(400).json({
      error: 'Missing credentials',
      message: 'Email and password are required'
    });
  }

  // Find user
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      tenant: true
    }
  });

  if (!user) {
    return res.status(401).json({
      error: 'Invalid credentials',
      message: 'Invalid email or password'
    });
  }

  if (!user.isActive) {
    return res.status(401).json({
      error: 'Account deactivated',
      message: 'Your account has been deactivated'
    });
  }

  // Check password
  const isValidPassword = await bcrypt.compare(password, user.password);

  if (!isValidPassword) {
    return res.status(401).json({
      error: 'Invalid credentials',
      message: 'Invalid email or password'
    });
  }

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() }
  });

  // Generate tokens
  const accessToken = generateToken(user);
  const refreshToken = generateRefreshToken(user);

  // Remove password from response
  const { password: _, ...userWithoutPassword } = user;

  res.json({
    message: 'Login successful',
    user: userWithoutPassword,
    accessToken,
    refreshToken
  });
}));

/**
 * @route   POST /api/auth/refresh
 * @desc    Refresh access token
 * @access  Public
 */
router.post('/refresh', asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(401).json({
      error: 'Refresh token required',
      message: 'Please provide a refresh token'
    });
  }

  try {
    const jwt = require('jsonwebtoken');
    const decoded = jwt.verify(refreshToken, process.env.JWT_SECRET);

    if (decoded.type !== 'refresh') {
      return res.status(401).json({
        error: 'Invalid token type',
        message: 'Token is not a refresh token'
      });
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: { tenant: true }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        error: 'Invalid token',
        message: 'User not found or inactive'
      });
    }

    // Generate new access token
    const newAccessToken = generateToken(user);

    res.json({
      message: 'Token refreshed successfully',
      accessToken: newAccessToken
    });

  } catch (error) {
    return res.status(401).json({
      error: 'Invalid refresh token',
      message: 'The refresh token is invalid or expired'
    });
  }
}));

/**
 * @route   POST /api/auth/logout
 * @desc    Logout user (client-side token removal)
 * @access  Public
 */
router.post('/logout', (req, res) => {
  res.json({
    message: 'Logout successful',
    note: 'Please remove tokens from client storage'
  });
});

/**
 * @route   GET /api/auth/me
 * @desc    Get current user profile
 * @access  Private
 */
router.get('/me', require('../middleware/auth').authenticateToken, (req, res) => {
  res.json({
    user: req.user
  });
});

module.exports = router;
