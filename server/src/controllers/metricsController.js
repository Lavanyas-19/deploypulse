const asyncHandler = require('../utils/asyncHandler');
const metricsService = require('../services/metricsService');

// GET /api/metrics/summary?service=&environment=&from=&to=
const getSummary = asyncHandler(async (req, res) => {
  const filters = metricsService.resolveFilters(req.query, req.user._id);
  const data = await metricsService.getSummary(filters);
  res.json({ success: true, data });
});

// GET /api/metrics/trends?granularity=week&service=&environment=&from=&to=
const getTrends = asyncHandler(async (req, res) => {
  const filters = metricsService.resolveFilters(req.query, req.user._id);
  const data = await metricsService.getTrends(filters, req.query.granularity);
  res.json({ success: true, data });
});

module.exports = { getSummary, getTrends };