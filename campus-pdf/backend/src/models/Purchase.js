const mongoose = require('mongoose');

const purchaseSchema = new mongoose.Schema(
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
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
    },
    purchasedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

purchaseSchema.index({ user: 1, purchasedAt: -1 });
purchaseSchema.index({ pdf: 1 });
purchaseSchema.index({ user: 1, pdf: 1 }, { unique: true });

module.exports = mongoose.model('Purchase', purchaseSchema);

