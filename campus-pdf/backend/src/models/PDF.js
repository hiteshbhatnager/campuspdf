const mongoose = require('mongoose');

const pdfSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 3000,
    },
    subject: {
      type: String,
      required: [true, 'Subject is required'],
      trim: true,
      maxlength: 100,
    },
    course: {
      type: String,
      required: [true, 'Course/Branch is required'],
      trim: true,
      maxlength: 100,
    },
    semester: {
      type: String,
      required: [true, 'Semester is required'],
      trim: true,
      maxlength: 20,
    },
    college: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: 'Assignment',
    },
    price: {
      type: Number,
      required: [true, 'Price in INR is required'],
      min: [1, 'Price must be at least ₹1'],
    },
    // Private object storage keys — NEVER exposed to frontend
    storageKey: {
      type: String,
      required: true,
      select: false,
    },
    previewKey: {
      type: String,
      default: '',
      select: false,
    },
    thumbnailKey: {
      type: String,
      default: '',
      select: false,
    },
    // Public-safe relative endpoint when thumbnail exists
    thumbnail: {
      type: String,
      default: '',
    },
    previewExcerpt: {
      type: String,
      maxlength: 1200,
      default: '',
    },
    pageCount: {
      type: Number,
      required: [true, 'Page count is required'],
      min: 1,
    },
    fileSizeBytes: {
      type: Number,
      default: 0,
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    purchaseCount: {
      type: Number,
      default: 0,
    },
    downloadCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: true },
  }
);

pdfSchema.index({ isPublished: 1, createdAt: -1 });
pdfSchema.index({ subject: 1, course: 1, semester: 1 });
pdfSchema.index({ category: 1 });
pdfSchema.index({ price: 1 });
pdfSchema.index({ title: 'text', description: 'text', subject: 'text', course: 'text' });

module.exports = mongoose.model('PDF', pdfSchema);
