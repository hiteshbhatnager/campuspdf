const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const ApiResponse = require('../utils/apiResponse');

const getProfile = async (req, res) => {
  return ApiResponse.success(res, { user: req.user.toSafeObject() }, 'Profile fetched');
};

const updateProfile = async (req, res, next) => {
  try {
    const allowed = ['name', 'college', 'course', 'semester'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return ApiResponse.success(res, { user: user.toSafeObject() }, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    const isValid = await user.comparePassword(currentPassword);
    if (!isValid) {
      return ApiResponse.error(res, 'Current password is incorrect', 400);
    }

    user.password = newPassword;
    await user.save();

    // Revoke all refresh tokens except current session if desired — revoking all ensures security
    await RefreshToken.updateMany(
      { user: user._id, revokedAt: null },
      { revokedAt: new Date() }
    );

    return ApiResponse.success(res, {}, 'Password updated successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  changePassword,
};

