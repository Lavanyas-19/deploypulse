const mongoose = require('mongoose');

const deploymentSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: [true, 'Service is required'] },
    environment: {
      type: String,
      required: [true, 'Environment is required'],
      enum: { values: ['development', 'staging', 'production'], message: 'Environment must be development, staging or production' },
    },
    version: { type: String, required: [true, 'Version is required'], trim: true, maxlength: [100, 'Version must be at most 100 characters'] },
    commitTime: { type: Date, required: [true, 'Commit time is required'] },
    deployedAt: { type: Date, required: [true, 'Deployment time is required'] },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: { values: ['success', 'failed', 'rolled_back'], message: 'Status must be success, failed or rolled_back' },
    },
    restoredAt: { type: Date },
    notes: { type: String, trim: true, maxlength: [500, 'Notes must be at most 500 characters'], default: '' },
  },
  { timestamps: true }
);

// Cross-field rules from docs/DESIGN.md. Runs on create and on save().
deploymentSchema.pre('validate', function () {
  const MAX_CLOCK_SKEW_MS = 5 * 60 * 1000; // tolerate small clock differences

  if (this.commitTime && this.deployedAt && this.deployedAt < this.commitTime) {
    this.invalidate('deployedAt', 'Deployment time cannot be before commit time');
  }
  if (this.deployedAt && this.deployedAt.getTime() > Date.now() + MAX_CLOCK_SKEW_MS) {
    this.invalidate('deployedAt', 'Deployment time cannot be in the future');
  }
  if (this.restoredAt) {
    if (this.status === 'success') {
      this.invalidate('restoredAt', 'Only failed or rolled back deployments can have a restore time');
    } else if (this.deployedAt && this.restoredAt <= this.deployedAt) {
      this.invalidate('restoredAt', 'Restore time must be after deployment time');
    }
  }
});

// Indexes that the metrics queries will rely on.
deploymentSchema.index({ owner: 1, service: 1, deployedAt: -1 });
deploymentSchema.index({ owner: 1, environment: 1, status: 1 });

module.exports = mongoose.model('Deployment', deploymentSchema);