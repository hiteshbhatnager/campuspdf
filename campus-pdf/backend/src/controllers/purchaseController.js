const Purchase = require('../models/Purchase');
const Order = require('../models/Order');
const PDF = require('../models/PDF');
const DownloadLog = require('../models/DownloadLog');
const { getSignedDownloadUrl } = require('../services/s3Service');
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

    const safeFilename = `${pdf.title.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60)}.pdf`;
    const { url, expiresIn } = await getSignedDownloadUrl(pdf.storageKey, safeFilename);

    await Promise.all([
      DownloadLog.create({
        user: req.user._id,
        pdf: pdf._id,
        ipAddress: req.ip || '',
        userAgent: (req.headers['user-agent'] || '').slice(0, 250),
      }),
      PDF.findByIdAndUpdate(pdf._id, { $inc: { downloadCount: 1 } }),
    ]);

    logger.info('Authorized PDF download URL issued', {
      userId: req.user._id.toString(),
      pdfId: pdf._id.toString(),
    });

    return ApiResponse.success(
      res,
      { downloadUrl: url, expiresIn },
      'Short-lived download link generated'
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyPurchases,
  getPurchaseHistory,
  downloadPDF,
};

