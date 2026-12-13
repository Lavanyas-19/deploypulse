const Deployment = require('../models/Deployment');
const Service = require('../models/Service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// Only fields a client may set (never `owner`).
const pickFields = (b) => ({
  service: b.service,
  environment: b.environment,
  version: b.version,
  commitTime: b.commitTime,
  deployedAt: b.deployedAt,
  status: b.status,
  restoredAt: b.restoredAt,
  notes: b.notes,
});

// A deployment may only point at a service the user owns.
const ensureServiceOwned = async (serviceId, ownerId) => {
  const exists = await Service.exists({ _id: serviceId, owner: ownerId });
  if (!exists) throw new ApiError(404, 'Service not found');
};

const findOwned = async (id, ownerId) => {
  const deployment = await Deployment.findOne({ _id: id, owner: ownerId });
  if (!deployment) throw new ApiError(404, 'Deployment not found');
  return deployment;
};

// GET /api/deployments?service=&environment=&status=&from=&to=&page=&limit=
const listDeployments = asyncHandler(async (req, res) => {
  const { service, environment, status, from, to } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);

  const filter = { owner: req.user._id };
  if (service) filter.service = String(service);
  if (environment) filter.environment = String(environment);
  if (status) filter.status = String(status);
  if (from || to) {
    filter.deployedAt = {};
    if (from) filter.deployedAt.$gte = new Date(from);
    if (to) filter.deployedAt.$lte = new Date(to);
  }

  const [deployments, total] = await Promise.all([
    Deployment.find(filter)
      .sort({ deployedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('service', 'name'),
    Deployment.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { deployments, pagination: { page, limit, total, pages: Math.ceil(total / limit) } },
  });
});

// GET /api/deployments/:id
const getDeployment = asyncHandler(async (req, res) => {
  const deployment = await findOwned(req.params.id, req.user._id);
  await deployment.populate('service', 'name');
  res.json({ success: true, data: { deployment } });
});

// POST /api/deployments
const createDeployment = asyncHandler(async (req, res) => {
  await ensureServiceOwned(req.body.service, req.user._id);
  const deployment = await Deployment.create({ ...pickFields(req.body), owner: req.user._id });
  res.status(201).json({ success: true, data: { deployment } });
});

// PUT /api/deployments/:id
// Loads and saves the document (instead of findOneAndUpdate) so the cross-field validation hook runs.
const updateDeployment = asyncHandler(async (req, res) => {
  const deployment = await findOwned(req.params.id, req.user._id);
  await ensureServiceOwned(req.body.service, req.user._id);
  deployment.set(pickFields(req.body));
  await deployment.save();
  res.json({ success: true, data: { deployment } });
});

// PATCH /api/deployments/:id/restore
const restoreDeployment = asyncHandler(async (req, res) => {
  const deployment = await findOwned(req.params.id, req.user._id);
  if (deployment.status === 'success') {
    throw new ApiError(400, 'Only failed or rolled back deployments can be restored');
  }
  deployment.restoredAt = req.body.restoredAt;
  await deployment.save();
  res.json({ success: true, data: { deployment } });
});

// DELETE /api/deployments/:id
const deleteDeployment = asyncHandler(async (req, res) => {
  const deployment = await findOwned(req.params.id, req.user._id);
  await deployment.deleteOne();
  res.json({ success: true, data: { message: 'Deployment deleted' } });
});

module.exports = {
  listDeployments,
  getDeployment,
  createDeployment,
  updateDeployment,
  restoreDeployment,
  deleteDeployment,
};