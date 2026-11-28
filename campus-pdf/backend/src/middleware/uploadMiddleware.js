const multer = require('multer');
const path = require('path');

const ALLOWED_PDF_MIMES = new Set(['application/pdf']);
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const MAX_PDF_SIZE = 50 * 1024 * 1024; // 50 MB
const MAX_THUMBNAIL_SIZE = 5 * 1024 * 1024; // 5 MB

const hasUnsafePathChars = (filename = '') => {
  const base = path.basename(filename);
  return (
    !base ||
    base !== filename ||
    filename.includes('..') ||
    filename.includes('/') ||
    filename.includes('\\') ||
    filename.includes('\0')
  );
};

const verifyMagicBytes = (buffer, kind) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return false;

  if (kind === 'pdf') {
    // %PDF-
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }

  if (kind === 'image') {
    // JPEG: FF D8 FF
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    const isPng =
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    // WEBP: RIFF....WEBP
    const isWebp =
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';
    return isJpeg || isPng || isWebp;
  }

  return false;
};

const sanitizeFilename = (originalName = 'file') => {
  const base = path.basename(originalName);
  const ext = path.extname(base).toLowerCase();
  const stem = path
    .basename(base, ext)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 60);
  return `${stem || 'document'}${ext}`;
};

const uploadPDF = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_SIZE,
    files: 2,
  },
  fileFilter: (req, file, cb) => {
    if (hasUnsafePathChars(file.originalname)) {
      return cb(new Error('Invalid filename'), false);
    }

    const ext = path.extname(file.originalname).toLowerCase();

    if (file.fieldname === 'pdf') {
      if (!ALLOWED_PDF_MIMES.has(file.mimetype) || ext !== '.pdf') {
        return cb(new Error('Only valid .pdf files are allowed'), false);
      }
      return cb(null, true);
    }

    if (file.fieldname === 'thumbnail') {
      if (!ALLOWED_IMAGE_MIMES.has(file.mimetype) || !ALLOWED_IMAGE_EXTS.has(ext)) {
        return cb(new Error('Thumbnail must be a JPEG, PNG, or WebP image'), false);
      }
      return cb(null, true);
    }

    return cb(new Error('Unexpected upload field'), false);
  },
});

const validateUploadedFiles = (files) => {
  if (files?.pdf?.[0]) {
    const pdfFile = files.pdf[0];
    if (pdfFile.size > MAX_PDF_SIZE) {
      throw Object.assign(new Error('PDF file exceeds 50 MB limit'), { statusCode: 400 });
    }
    if (!verifyMagicBytes(pdfFile.buffer, 'pdf')) {
      throw Object.assign(new Error('Invalid PDF file signature'), { statusCode: 400 });
    }
  }

  if (files?.thumbnail?.[0]) {
    const thumb = files.thumbnail[0];
    if (thumb.size > MAX_THUMBNAIL_SIZE) {
      throw Object.assign(new Error('Thumbnail exceeds 5 MB limit'), { statusCode: 400 });
    }
    if (!verifyMagicBytes(thumb.buffer, 'image')) {
      throw Object.assign(new Error('Invalid thumbnail image signature'), { statusCode: 400 });
    }
  }
};

module.exports = {
  uploadPDF,
  validateUploadedFiles,
  verifyMagicBytes,
  sanitizeFilename,
};

