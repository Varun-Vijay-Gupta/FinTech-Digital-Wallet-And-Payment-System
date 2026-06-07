const express = require('express');
const { authenticate } = require('../middleware/auth');
const { getAlerts } = require('../services/fraudService');

const router = express.Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const alerts = await getAlerts(req.user.id, 50);
    res.json({ success: true, data: { alerts } });
  } catch (err) {
    console.error('Fraud alerts error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch alerts' });
  }
});

module.exports = router;
