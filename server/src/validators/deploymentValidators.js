const { body, param, query } = require('express-validator');

const ENVIRONMENTS = ['development', 'staging', 'production'];
const STATUSES = ['success', 'failed', 'rolled_back'];

const idRule = [param('id').isMongoId().withMessage('Invalid deployment id')];

const deploymentRules = [
  body('service').isMongoId().withMessage('A valid service id is required'),
  body('environment').isIn(ENVIRONMENTS).withMessage('Environment must be development, staging or production'),
  body('version').trim().isLength({ min: 1, max: 100 }).withMessage('Version is required (max 100 characters)'),
  body('commitTime').isISO8601({ strict: true }).withMessage('Commit time must be an ISO 8601 date'),
  body('deployedAt').isISO8601({ strict: true }).withMessage('Deployment time must be an ISO 8601 date'),
  body('status').isIn(STATUSES).withMessage('Status must be success, failed or rolled_back'),
  body('restoredAt').optional({ values: 'null' }).isISO8601({ strict: true }).withMessage('Restore time must be an ISO 8601 date'),
  body('notes').optional().trim().isLength({ max: 500 }).withMessage('Notes must be at most 500 characters'),
];

const restoreRules = [
  body('restoredAt').isISO8601({ strict: true }).withMessage('Restore time must be an ISO 8601 date'),
];

const listRules = [
  query('service').optional().isMongoId().withMessage('Invalid service id'),
  query('environment').optional().isIn(ENVIRONMENTS).withMessage('Invalid environment'),
  query('status').optional().isIn(STATUSES).withMessage('Invalid status'),
  query('from').optional().isISO8601({ strict: true }).withMessage('"from" must be an ISO 8601 date'),
  query('to').optional().isISO8601({ strict: true }).withMessage('"to" must be an ISO 8601 date'),
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be 1 or more'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
];

module.exports = { idRule, deploymentRules, restoreRules, listRules };