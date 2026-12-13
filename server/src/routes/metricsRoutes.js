const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { metricsRules, trendsRules } = require('../validators/metricsValidators');
const { getSummary, getTrends } = require('../controllers/metricsController');

const router = express.Router();

router.use(protect);

router.get('/summary', metricsRules, validate, getSummary);
router.get('/trends', trendsRules, validate, getTrends);

module.exports = router;