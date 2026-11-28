const mongoose = require('mongoose');

const downloadLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    pdf: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PDF',
      required: true,
    },
    downloadedAt: {
      type: Date,
      default: Date.now,
    },
    ipAddress: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: false,
  }
);

downloadLogSchema.index({ user: 1, downloadedAt: -1 });
downloadLogSchema.index({ pdf: 1, downloadedAt: -1 });
downloadLogSchema.index({ downloadedAt: -1 });

module.exports = mongoose.model('DownloadLog', downloadLogSchema);

