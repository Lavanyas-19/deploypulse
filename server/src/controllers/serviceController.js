const Service = require('../models/Service');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const Deployment = require('../models/Deployment');

// Pick only the fields a client may set (prevents setting `owner` from the request body).
const pickFields = ({ name, description, repoUrl }) => ({ name, description, repoUrl });

// GET /api/services
const listServices = asyncHandler(async (req, res) => {
  const services = await Service.find({ owner: req.user._id }).sort({ name: 1 });
  res.json({ success: true, data: { services } });
});

// POST /api/services
const createService = asyncHandler(async (req, res) => {
  const service = await Service.create({ ...pickFields(req.body), owner: req.user._id });
  res.status(201).json({ success: true, data: { service } });
});

// PUT /api/services/:id
const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findOneAndUpdate(
    { _id: req.params.id, owner: req.user._id }, // scoped to the logged-in user
    pickFields(req.body),
    { new: true, runValidators: true }
  );
  if (!service) throw new ApiError(404, 'Service not found');
  res.json({ success: true, data: { service } });
});

// DELETE /api/services/:id
const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!service) throw new ApiError(404, 'Service not found');
  // Remove the service's deployments too, so no orphaned records are left behind.
  const { deletedCount } = await Deployment.deleteMany({ service: service._id, owner: req.user._id });
  res.json({ success: true, data: { message: 'Service deleted', deletedDeployments: deletedCount } });
});

module.exports = { listServices, createService, updateService, deleteService };