const { query } = require('express-validator');

const metricsRules = [
  query('service').optional().isMongoId().withMessage('Invalid service id'),
  query('environment').optional().isIn(['development', 'staging', 'production']).withMessage('Invalid environment'),
  query('from').optional().isISO8601({ strict: true }).withMessage('"from" must be an ISO 8601 date'),
  query('to').optional().isISO8601({ strict: true }).withMessage('"to" must be an ISO 8601 date'),
];

const trendsRules = [
  ...metricsRules,
  query('granularity').optional().isIn(['day', 'week']).withMessage('Granularity must be day or week'),
];

module.exports = { metricsRules, trendsRules };