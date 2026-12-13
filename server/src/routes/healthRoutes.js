const express = require('express');

const router = express.Router();

// GET /api/health: used to check that the API is running.
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: { status: 'ok', uptime: process.uptime() },
  });
});

module.exports = router;