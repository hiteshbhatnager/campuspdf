const User = require('../models/User');
const Order = require('../models/Order');
const Purchase = require('../models/Purchase');
const PDF = require('../models/PDF');
const DownloadLog = require('../models/DownloadLog');
const Category = require('../models/Category');
const ApiResponse = require('../utils/apiResponse');

const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalStudents,
      totalPDFs,
      publishedPDFs,
      totalOrders,
      paidOrders,
      revenueAgg,
      totalDownloads,
      recentOrders,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      PDF.countDocuments({}),
      PDF.countDocuments({ isPublished: true }),
      Order.countDocuments({}),
      Order.countDocuments({ status: 'paid' }),
      Order.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      DownloadLog.countDocuments({}),
      Order.find({ status: 'paid' })
        .sort('-createdAt')
        .limit(10)
        .populate('user', 'name email')
        .populate('pdf', 'title subject price'),
    ]);

    return ApiResponse.success(res, {
      totalStudents,
      totalPDFs,
      publishedPDFs,
      totalOrders,
      paidOrders,
      totalRevenue: revenueAgg[0]?.total || 0,
      totalDownloads,
      recentOrders,
    });
  } catch (error) {
    next(error);
  }
};

const getSalesAnalytics = async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [dailySales, topPDFs, downloadStats, statusBreakdown] = await Promise.all([
      Order.aggregate([
        { $match: { status: 'paid', createdAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            revenue: { $sum: '$amount' },
            salesCount: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      PDF.find({})
        .sort('-purchaseCount')
        .limit(10)
        .select('title subject course price purchaseCount downloadCount isPublished'),
      DownloadLog.aggregate([
        { $match: { downloadedAt: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$downloadedAt' } },
            downloads: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 }, amount: { $sum: '$amount' } } },
      ]),
    ]);

    return ApiResponse.success(res, {
      dailySales,
      topPDFs,
      downloadStats,
      statusBreakdown,
    });
  } catch (error) {
    next(error);
  }
};

const getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const filter = { role: 'student' };
    if (search && typeof search === 'string' && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.$or = [
        { name: { $regex: escaped, $options: 'i' } },
        { email: { $regex: escaped, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(filter).sort('-createdAt').skip(skip).limit(limitNum),
      User.countDocuments(filter),
    ]);

    // Attach purchase count per student
    const userIds = users.map((u) => u._id);
    const purchaseCounts = await Purchase.aggregate([
      { $match: { user: { $in: userIds } } },
      { $group: { _id: '$user', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(purchaseCounts.map((c) => [c._id.toString(), c.count]));

    const enriched = users.map((u) => ({
      ...u.toSafeObject(),
      purchaseCount: countMap.get(u._id.toString()) || 0,
    }));

    return ApiResponse.paginated(res, enriched, {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    });
  } catch (error) {
    next(error);
  }
};

const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user || user.role === 'admin') {
      return ApiResponse.error(res, 'Student not found', 404);
    }

    user.isActive = !user.isActive;
    await user.save();

    return ApiResponse.success(
      res,
      { user: user.toSafeObject() },
      `Student ${user.isActive ? 'activated' : 'deactivated'}`
    );
  } catch (error) {
    next(error);
  }
};

const getAllOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status } = req.query;
    const filter = {};
    if (status && ['pending', 'paid', 'failed', 'refunded'].includes(status)) {
      filter.status = status;
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort('-createdAt')
        .skip(skip)
        .limit(limitNum)
        .populate('user', 'name email')
        .populate('pdf', 'title subject price'),
      Order.countDocuments(filter),
    ]);

    return ApiResponse.paginated(res, orders, {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum) || 1,
    });
  } catch (error) {
    next(error);
  }
};

const listCategories = async (req, res, next) => {
  try {
    const items = await Category.find({}).sort({ type: 1, name: 1 });
    return ApiResponse.success(res, { items });
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const { name, type } = req.body;
    const item = await Category.create({ name: name.trim(), type });
    return ApiResponse.success(res, { item }, 'Item added', 201);
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const deleted = await Category.findByIdAndDelete(req.params.id);
    if (!deleted) return ApiResponse.error(res, 'Category not found', 404);
    return ApiResponse.success(res, {}, 'Item deleted');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getSalesAnalytics,
  getUsers,
  toggleUserStatus,
  getAllOrders,
  listCategories,
  createCategory,
  deleteCategory,
};

