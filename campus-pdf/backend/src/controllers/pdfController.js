const PDF = require('../models/PDF');
const Purchase = require('../models/Purchase');
const Category = require('../models/Category');
const { validateUploadedFiles } = require('../middleware/uploadMiddleware');
const { inspectAndCreatePreview } = require('../services/pdfService');
const {
  uploadPrivatePDF,
  uploadCoverImage,
  fetchPrivatePDFStream,
  deleteAsset,
  createSignedStreamToken,
  verifySignedStreamToken,
} = require('../services/cloudinaryService');
const ApiResponse = require('../utils/apiResponse');

const ALLOWED_SORTS = {
  newest: '-createdAt',
  oldest: 'createdAt',
  price_asc: 'price',
  price_desc: '-price',
  popular: '-purchaseCount',
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const listPDFs = async (req, res, next) => {
  try {
    const {
      search,
      course,
      semester,
      subject,
      category,
      minPrice,
      maxPrice,
      sort = 'newest',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = { isPublished: true };

    if (search && typeof search === 'string' && search.trim()) {
      const term = escapeRegex(search.trim());
      filter.$or = [
        { title: { $regex: term, $options: 'i' } },
        { subject: { $regex: term, $options: 'i' } },
        { description: { $regex: term, $options: 'i' } },
        { course: { $regex: term, $options: 'i' } },
      ];
    }

    if (course && typeof course === 'string') {
      filter.course = { $regex: `^${escapeRegex(course.trim())}$`, $options: 'i' };
    }
    if (semester && typeof semester === 'string') {
      filter.semester = semester.trim();
    }
    if (subject && typeof subject === 'string') {
      filter.subject = { $regex: escapeRegex(subject.trim()), $options: 'i' };
    }
    if (category && typeof category === 'string') {
      filter.category = { $regex: `^${escapeRegex(category.trim())}$`, $options: 'i' };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined && minPrice !== '') filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined && maxPrice !== '') filter.price.$lte = Number(maxPrice);
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
    const skip = (pageNum - 1) * limitNum;
    const sortQuery = ALLOWED_SORTS[sort] || '-createdAt';

    const [pdfs, total] = await Promise.all([
      PDF.find(filter)
        .sort(sortQuery)
        .skip(skip)
        .limit(limitNum)
        .populate('uploadedBy', 'name'),
      PDF.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, pdfs, {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    });
  } catch (error) {
    next(error);
  }
};

const getFilterMetadata = async (req, res, next) => {
  try {
    const [categories, subjects, courses] = await Promise.all([
      Category.find({ type: 'category', isActive: true }).sort('name'),
      Category.find({ type: 'subject', isActive: true }).sort('name'),
      Category.find({ type: 'course', isActive: true }).sort('name'),
    ]);

    return ApiResponse.success(res, {
      categories: categories.map((c) => c.name),
      subjects: subjects.map((s) => s.name),
      courses: courses.map((c) => c.name),
    });
  } catch (error) {
    next(error);
  }
};

const getPDF = async (req, res, next) => {
  try {
    const pdf = await PDF.findOne({ _id: req.params.id, isPublished: true }).populate(
      'uploadedBy',
      'name'
    );
    if (!pdf) {
      return ApiResponse.error(res, 'PDF not found', 404);
    }

    let hasPurchased = false;
    if (req.user) {
      const purchase = await Purchase.findOne({ user: req.user._id, pdf: pdf._id });
      hasPurchased = Boolean(purchase);
    }

    return ApiResponse.success(res, { pdf, hasPurchased });
  } catch (error) {
    next(error);
  }
};

/**
 * Safe preview endpoint — returns a short-lived backend stream URL for the
 * watermarked single-page preview PDF or safe excerpt, NEVER exposing the
 * original private PDF storageKey or Cloudinary credentials.
 */
const getPDFPreview = async (req, res, next) => {
  try {
    const pdf = await PDF.findOne({ _id: req.params.id, isPublished: true }).select('+previewKey');
    if (!pdf) {
      return ApiResponse.error(res, 'PDF not found', 404);
    }

    let previewUrl = null;
    let expiresIn = null;
    if (pdf.previewKey) {
      const { expires, sig, expiresIn: ttl } = createSignedStreamToken({
        scope: 'preview',
        resourceId: pdf._id.toString(),
        expiresInSec: 60,
      });
      const backendOrigin = (
        process.env.BACKEND_URL || `${req.protocol}://${req.get('host')}`
      ).replace(/\/+$/, '');
      previewUrl = `${backendOrigin}/api/v1/pdfs/${pdf._id}/preview/file?expires=${expires}&sig=${sig}`;
      expiresIn = ttl;
    }

    return ApiResponse.success(res, {
      title: pdf.title,
      pageCount: pdf.pageCount,
      previewExcerpt: pdf.previewExcerpt,
      previewUrl,
      expiresIn,
      notice: 'Sample preview only. Purchase to unlock the complete unwatermarked PDF.',
    });
  } catch (error) {
    next(error);
  }
};

const streamPDFPreview = async (req, res, next) => {
  try {
    const { expires, sig } = req.query;
    const isValid = verifySignedStreamToken({
      scope: 'preview',
      resourceId: req.params.id,
      expires,
      sig,
    });
    if (!isValid) {
      return ApiResponse.error(res, 'Preview link invalid or expired', 403);
    }

    const pdf = await PDF.findOne({ _id: req.params.id, isPublished: true }).select('+previewKey');
    if (!pdf || !pdf.previewKey) {
      return ApiResponse.error(res, 'Preview not available', 404);
    }

    const { stream, contentLength } = await fetchPrivatePDFStream(pdf.previewKey, 60, false);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline; filename="preview.pdf"');
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (contentLength) res.setHeader('Content-Length', contentLength);

    stream.on('error', next);
    stream.pipe(res);
  } catch (error) {
    next(error);
  }
};

const streamPDFThumbnail = async (req, res, next) => {
  try {
    const pdf = await PDF.findOne({ _id: req.params.id });
    if (!pdf || !pdf.thumbnail || !pdf.thumbnail.startsWith('http')) {
      return ApiResponse.error(res, 'Thumbnail not found', 404);
    }
    return res.redirect(pdf.thumbnail);
  } catch (error) {
    next(error);
  }
};

// Admin endpoints
const adminListPDFs = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const filter = {};
    if (search && typeof search === 'string' && search.trim()) {
      const term = escapeRegex(search.trim());
      filter.$or = [
        { title: { $regex: term, $options: 'i' } },
        { subject: { $regex: term, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [pdfs, total] = await Promise.all([
      PDF.find(filter).sort('-createdAt').skip(skip).limit(limitNum).populate('uploadedBy', 'name'),
      PDF.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, pdfs, {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    });
  } catch (error) {
    next(error);
  }
};

const adminGetPDF = async (req, res, next) => {
  try {
    const pdf = await PDF.findById(req.params.id);
    if (!pdf) return ApiResponse.error(res, 'PDF not found', 404);
    return ApiResponse.success(res, { pdf });
  } catch (error) {
    next(error);
  }
};

const uploadPDF = async (req, res, next) => {
  let uploadedStorageKey = '';
  let uploadedPreviewKey = '';
  let uploadedThumbKey = '';

  try {
    if (!req.files?.pdf?.[0]) {
      return ApiResponse.error(res, 'PDF file is required', 400);
    }

    validateUploadedFiles(req.files);
    const pdfFile = req.files.pdf[0];

    // Verify actual PDF integrity and generate 1-page watermarked preview
    let parsed;
    try {
      parsed = await inspectAndCreatePreview(pdfFile.buffer);
    } catch {
      return ApiResponse.error(res, 'Uploaded file is corrupted or not a readable PDF', 400);
    }

    const mainUpload = await uploadPrivatePDF(pdfFile.buffer, 'campuspdf/pdfs');
    uploadedStorageKey = mainUpload.publicId;

    const previewUpload = await uploadPrivatePDF(parsed.previewBuffer, 'campuspdf/previews');
    uploadedPreviewKey = previewUpload.publicId;

    let thumbnailUrl = '';
    if (req.files.thumbnail?.[0]) {
      const thumbUpload = await uploadCoverImage(req.files.thumbnail[0].buffer);
      uploadedThumbKey = thumbUpload.publicId;
      thumbnailUrl = thumbUpload.secureUrl;
    }

    const {
      title,
      description,
      subject,
      course,
      semester,
      college,
      price,
      pageCount,
      category,
      previewExcerpt,
      isPublished,
    } = req.body;

    const pdf = await PDF.create({
      title,
      description,
      subject,
      course,
      semester,
      college: college || '',
      category: category || 'Assignment',
      price: Number(price),
      pageCount: Number(pageCount) || parsed.pageCount,
      fileSizeBytes: pdfFile.size,
      storageKey: uploadedStorageKey,
      previewKey: uploadedPreviewKey,
      thumbnailKey: uploadedThumbKey,
      thumbnail: thumbnailUrl,
      previewExcerpt: previewExcerpt || '',
      uploadedBy: req.user._id,
      isPublished: isPublished === 'true' || isPublished === true,
    });

    const safePdf = await PDF.findById(pdf._id);
    return ApiResponse.success(res, { pdf: safePdf }, 'PDF uploaded securely', 201);
  } catch (error) {
    // Roll back any Cloudinary uploads if DB save failed
    await Promise.all([
      uploadedStorageKey ? deleteAsset(uploadedStorageKey, 'raw', 'private') : Promise.resolve(),
      uploadedPreviewKey ? deleteAsset(uploadedPreviewKey, 'raw', 'private') : Promise.resolve(),
      uploadedThumbKey ? deleteAsset(uploadedThumbKey, 'image', 'upload') : Promise.resolve(),
    ]);
    next(error);
  }
};

const updatePDF = async (req, res, next) => {
  try {
    const pdf = await PDF.findById(req.params.id).select('+storageKey +previewKey +thumbnailKey');
    if (!pdf) {
      return ApiResponse.error(res, 'PDF not found', 404);
    }

    validateUploadedFiles(req.files);

    const editable = [
      'title',
      'description',
      'subject',
      'course',
      'semester',
      'college',
      'category',
      'price',
      'pageCount',
      'previewExcerpt',
    ];

    for (const field of editable) {
      if (req.body[field] !== undefined) {
        pdf[field] =
          field === 'price' || field === 'pageCount' ? Number(req.body[field]) : req.body[field];
      }
    }

    if (req.body.isPublished !== undefined) {
      pdf.isPublished = req.body.isPublished === 'true' || req.body.isPublished === true;
    }

    // Replace PDF binary & regenerate watermarked preview if a new PDF was provided
    if (req.files?.pdf?.[0]) {
      const newPdfFile = req.files.pdf[0];
      let parsed;
      try {
        parsed = await inspectAndCreatePreview(newPdfFile.buffer);
      } catch {
        return ApiResponse.error(res, 'Replacement file is corrupted or not a readable PDF', 400);
      }

      const [mainUpload, previewUpload] = await Promise.all([
        uploadPrivatePDF(newPdfFile.buffer, 'campuspdf/pdfs'),
        uploadPrivatePDF(parsed.previewBuffer, 'campuspdf/previews'),
      ]);

      const oldStorageKey = pdf.storageKey;
      const oldPreviewKey = pdf.previewKey;

      pdf.storageKey = mainUpload.publicId;
      pdf.previewKey = previewUpload.publicId;
      pdf.fileSizeBytes = newPdfFile.size;
      if (req.body.pageCount === undefined) {
        pdf.pageCount = parsed.pageCount;
      }

      await Promise.all([
        oldStorageKey ? deleteAsset(oldStorageKey, 'raw', 'private') : Promise.resolve(),
        oldPreviewKey ? deleteAsset(oldPreviewKey, 'raw', 'private') : Promise.resolve(),
      ]);
    }

    if (req.files?.thumbnail?.[0]) {
      const thumbUpload = await uploadCoverImage(req.files.thumbnail[0].buffer);
      if (pdf.thumbnailKey) {
        await deleteAsset(pdf.thumbnailKey, 'image', 'upload');
      }
      pdf.thumbnailKey = thumbUpload.publicId;
      pdf.thumbnail = thumbUpload.secureUrl;
    }

    await pdf.save();
    const safePdf = await PDF.findById(pdf._id);
    return ApiResponse.success(res, { pdf: safePdf }, 'PDF updated successfully');
  } catch (error) {
    next(error);
  }
};

const deletePDF = async (req, res, next) => {
  try {
    const pdf = await PDF.findById(req.params.id).select('+storageKey +previewKey +thumbnailKey');
    if (!pdf) {
      return ApiResponse.error(res, 'PDF not found', 404);
    }

    await Promise.all([
      deleteAsset(pdf.storageKey, 'raw', 'private'),
      deleteAsset(pdf.previewKey, 'raw', 'private'),
      deleteAsset(pdf.thumbnailKey, 'image', 'upload'),
    ]);

    await PDF.findByIdAndDelete(req.params.id);
    return ApiResponse.success(res, {}, 'PDF deleted permanently');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listPDFs,
  getFilterMetadata,
  getPDF,
  getPDFPreview,
  streamPDFPreview,
  streamPDFThumbnail,
  adminListPDFs,
  adminGetPDF,
  uploadPDF,
  updatePDF,
  deletePDF,
};

