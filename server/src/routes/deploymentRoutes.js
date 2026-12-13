const express = require('express');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { idRule, deploymentRules, restoreRules, listRules } = require('../validators/deploymentValidators');
const {
  listDeployments,
  getDeployment,
  createDeployment,
  updateDeployment,
  restoreDeployment,
  deleteDeployment,
} = require('../controllers/deploymentController');

const router = express.Router();

router.use(protect); // every deployment route requires login

router.get('/', listRules, validate, listDeployments);
router.post('/', deploymentRules, validate, createDeployment);
router.get('/:id', idRule, validate, getDeployment);
router.put('/:id', idRule, deploymentRules, validate, updateDeployment);
router.patch('/:id/restore', idRule, restoreRules, validate, restoreDeployment);
router.delete('/:id', idRule, validate, deleteDeployment);

module.exports = router;