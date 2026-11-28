const Purchase = require('../models/Purchase');
const Order = require('../models/Order');
const PDF = require('../models/PDF');
const DownloadLog = require('../models/DownloadLog');
const {
  isStorageConfigured,
  fetchPrivatePDFStream,
  createSignedStreamToken,
  verifySignedStreamToken,
} = require('../services/cloudinaryService');
const ApiResponse = require('../utils/apiResponse');
const logger = require('../utils/logger');

const getMyPurchases = async (req, res, next) => {
  try {
    const purchases = await Purchase.find({ user: req.user._id })
      .populate('pdf')
      .populate('order', 'amount currency status razorpayOrderId createdAt paidAt')
      .sort('-purchasedAt');

    return ApiResponse.success(res, { purchases });
  } catch (error) {
    next(error);
  }
};

const getPurchaseHistory = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate('pdf', 'title subject course semester price')
      .sort('-createdAt');

    return ApiResponse.success(res, { orders });
  } catch (error) {
    next(error);
  }
};

/**
 * Step 1: Authorizes purchase ownership and returns a short-lived (60-120s)
 * HMAC-signed backend download link bound to the authenticated user & PDF.
 */
const downloadPDF = async (req, res, next) => {
  try {
    const { pdfId } = req.params;

    // Strict ownership verification
    const purchase = await Purchase.findOne({ user: req.user._id, pdf: pdfId });
    if (!purchase) {
      return ApiResponse.error(res, 'Access denied: You have not purchased this PDF', 403);
    }

    const pdf = await PDF.findById(pdfId).select('+storageKey');
    if (!pdf || !pdf.storageKey) {
      return ApiResponse.error(res, 'PDF file not found', 404);
    }

    if (!isStorageConfigured()) {
      return ApiResponse.error(res, 'PDF storage is not configured', 503);
    }

    const { expires, sig, expiresIn } = createSignedStreamToken({
      scope: 'download',
      resourceId: pdf._id.toString(),
      userId: req.user._id.toString(),
      expiresInSec: Number(process.env.SIGNED_URL_EXPIRY_SECONDS) || 90,
    });

    const backendOrigin = (
      process.env.BACKEND_URL || `${req.protocol}://${req.get('host')}`
    ).replace(/\/+$/, '');
    const downloadUrl = `${backendOrigin}/api/v1/downloads/${pdf._id}/file?expires=${expires}&sig=${sig}`;

    await Promise.all([
      DownloadLog.create({
        user: req.user._id,
        pdf: pdf._id,
        ipAddress: req.ip || '',
        userAgent: (req.headers['user-agent'] || '').slice(0, 250),
      }),
      PDF.findByIdAndUpdate(pdf._id, { $inc: { downloadCount: 1 } }),
    ]);

    logger.info('Authorized PDF download link issued', {
      userId: req.user._id.toString(),
      pdfId: pdf._id.toString(),
    });

    return ApiResponse.success(
      res,
      { downloadUrl, expiresIn },
      'Short-lived download link generated'
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Step 2: Streams the private Cloudinary raw PDF only after re-verifying
 * user session cookie, HMAC signature/expiry, and Purchase ownership.
 */
const streamPurchasedPDF = async (req, res, next) => {
  try {
    const { pdfId } = req.params;
    const { expires, sig } = req.query;

    const isValidToken = verifySignedStreamToken({
      scope: 'download',
      resourceId: pdfId,
      userId: req.user._id.toString(),
      expires,
      sig,
    });

    if (!isValidToken) {
      return ApiResponse.error(res, 'Download link is invalid or expired', 403);
    }

    const purchase = await Purchase.findOne({ user: req.user._id, pdf: pdfId });
    if (!purchase) {
      return ApiResponse.error(res, 'Access denied: You have not purchased this PDF', 403);
    }

    const pdf = await PDF.findById(pdfId).select('+storageKey');
    if (!pdf || !pdf.storageKey) {
      return ApiResponse.error(res, 'PDF file not found', 404);
    }

    const safeFilename = `${pdf.title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)}.pdf`;
    const { stream, contentLength } = await fetchPrivatePDFStream(pdf.storageKey, 60, true);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
    res.setHeader('Cache-Control', 'private, no-store, no-cache, must-revalidate');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (contentLength) res.setHeader('Content-Length', contentLength);

    stream.on('error', next);
    stream.pipe(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyPurchases,
  getPurchaseHistory,
  downloadPDF,
  streamPurchasedPDF,
};
