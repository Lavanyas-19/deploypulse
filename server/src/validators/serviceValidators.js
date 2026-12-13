const { body, param } = require('express-validator');

const idRule = [param('id').isMongoId().withMessage('Invalid service id')];

const serviceRules = [
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('description').optional().trim().isLength({ max: 200 }).withMessage('Description must be at most 200 characters'),
  body('repoUrl')
    .optional({ values: 'falsy' })
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Repository URL must be a valid http(s) URL'),
];

module.exports = { idRule, serviceRules };