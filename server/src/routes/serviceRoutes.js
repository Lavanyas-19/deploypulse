const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idRule, serviceRules } = require('../validators/serviceValidators');
const {
  listServices,
  createService,
  updateService,
  deleteService,
} = require('../controllers/serviceController');

const router = express.Router();

router.use(protect); // every service route requires login

router.get('/', listServices);
router.post('/', serviceRules, validate, createService);
router.put('/:id', idRule, serviceRules, validate, updateService);
router.delete('/:id', idRule, validate, deleteService);

module.exports = router;