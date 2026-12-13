const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    description: { type: String, trim: true, maxlength: [200, 'Description must be at most 200 characters'], default: '' },
    repoUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (v) => !v || /^https?:\/\/\S+$/i.test(v),
        message: 'Repository URL must start with http:// or https://',
      },
    },
  },
  { timestamps: true }
);

// A user cannot have two services with the same name; different users can.
serviceSchema.index({ owner: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Service', serviceSchema);