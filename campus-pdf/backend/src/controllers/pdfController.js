const PDF = require('../models/PDF');
const Purchase = require('../models/Purchase');
const Category = require('../models/Category');
const { validateUploadedFiles } = require('../middleware/uploadMiddleware');
const { inspectAndCreatePreview } = require('../services/pdfService');
const {
  uploadPrivateObject,
  deletePrivateObject,
  getSignedPreviewUrl,
  getObjectStream,
} = require('../services/s3Service');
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
 * Safe preview endpoint — returns only a watermarked single-page preview URL
 * or safe text excerpt, NEVER exposing the original private PDF storage key.
 */
const getPDFPreview = async (req, res, next) => {
  try {
    const pdf = await PDF.findOne({ _id: req.params.id, isPublished: true }).select('+previewKey');
    if (!pdf) {
      return ApiResponse.error(res, 'PDF not found', 404);
    }

    let previewUrl = null;
    if (pdf.previewKey) {
      const signed = await getSignedPreviewUrl(pdf.previewKey, 60);
      previewUrl = signed.url;
    }

    return ApiResponse.success(res, {
      title: pdf.title,
      pageCount: pdf.pageCount,
      previewExcerpt: pdf.previewExcerpt,
      previewUrl,
      expiresIn: previewUrl ? 60 : null,
      notice: 'Sample preview only. Purchase to unlock the complete unwatermarked PDF.',
    });
  } catch (error) {
    next(error);
  }
};

const streamPDFThumbnail = async (req, res, next) => {
  try {
    const pdf = await PDF.findOne({ _id: req.params.id }).select('+thumbnailKey');
    if (!pdf || !pdf.thumbnailKey || !pdf.thumbnailKey.startsWith('thumbnails/')) {
      return ApiResponse.error(res, 'Thumbnail not found', 404);
    }

    const s3Object = await getObjectStream(pdf.thumbnailKey);
    res.setHeader('Content-Type', s3Object.ContentType || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    s3Object.Body.pipe(res);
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

    const storageKey = await uploadPrivateObject(
      pdfFile.buffer,
      pdfFile.originalname,
      'application/pdf',
      'pdfs'
    );

    const previewKey = await uploadPrivateObject(
      parsed.previewBuffer,
      'preview.pdf',
      'application/pdf',
      'previews'
    );

    let thumbnailKey = '';
    if (req.files.thumbnail?.[0]) {
      const thumb = req.files.thumbnail[0];
      thumbnailKey = await uploadPrivateObject(
        thumb.buffer,
        thumb.originalname,
        thumb.mimetype,
        'thumbnails'
      );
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
      storageKey,
      previewKey,
      thumbnailKey,
      previewExcerpt: previewExcerpt || '',
      uploadedBy: req.user._id,
      isPublished: isPublished === 'true' || isPublished === true,
    });

    if (thumbnailKey) {
      pdf.thumbnail = `/api/v1/pdfs/${pdf._id}/thumbnail`;
      await pdf.save();
    }

    const safePdf = await PDF.findById(pdf._id);
    return ApiResponse.success(res, { pdf: safePdf }, 'PDF uploaded securely', 201);
  } catch (error) {
    next(error);
  }
};

const updatePDF = async (req, res, next) => {
  try {
    const pdf = await PDF.findById(req.params.id).select('+thumbnailKey');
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

    if (req.files?.thumbnail?.[0]) {
      const thumb = req.files.thumbnail[0];
      if (pdf.thumbnailKey) await deletePrivateObject(pdf.thumbnailKey);
      pdf.thumbnailKey = await uploadPrivateObject(
        thumb.buffer,
        thumb.originalname,
        thumb.mimetype,
        'thumbnails'
      );
      pdf.thumbnail = `/api/v1/pdfs/${pdf._id}/thumbnail`;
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
      deletePrivateObject(pdf.storageKey),
      deletePrivateObject(pdf.previewKey),
      deletePrivateObject(pdf.thumbnailKey),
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
  streamPDFThumbnail,
  adminListPDFs,
  adminGetPDF,
  uploadPDF,
  updatePDF,
  deletePDF,
};

