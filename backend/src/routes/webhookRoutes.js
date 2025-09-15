const express = require('express');
const router = express.Router();
const webhookController = require('../controllers/webhookController');

// Parse raw JSON for webhooks
router.use(express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf.toString();
  }
}));

// Shopify webhook endpoint
router.post('/shopify', webhookController.handleShopifyWebhook);

module.exports = router;
