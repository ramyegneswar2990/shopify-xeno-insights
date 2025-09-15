const express = require('express');
const bodyParser = require('body-parser');
const app = express();
const port = 5001; // Different port from your main app

app.use(bodyParser.json());

// Simple webhook endpoint
app.post('/api/webhook-test', (req, res) => {
  console.log('\n=== Webhook Received ===');
  console.log('Headers:', JSON.stringify(req.headers, null, 2));
  console.log('Body:', JSON.stringify(req.body, null, 2));
  console.log('========================\n');
  
  // Always respond with 200 OK to acknowledge receipt
  res.status(200).send('Webhook received');
});

// Simple GET endpoint to test if server is running
app.get('/', (req, res) => {
  res.send('Webhook test server is running. Use POST /api/webhook-test to test webhooks.');
});

app.listen(port, () => {
  console.log(`Webhook test server running at http://localhost:${port}`);
  console.log(`Test webhook URL: http://localhost:${port}/api/webhook-test`);
});
