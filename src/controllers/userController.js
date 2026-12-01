import User from '../models/User.js';
import { errorResponse, paginatedResponse, successResponse } from '../utils/apiResponse.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    List users for role management (Admin only)
 * @route   GET /api/v1/users
 * @access  Private (Admin)
 */
export const listUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(Math.max(1, parseInt(req.query.limit, 10) || 20), 100);
    const skip = (page - 1) * limit;

    const query = {};
    if (req.query.role) {
      query.role = req.query.role;
    }

    if (req.query.q && req.query.q.trim()) {
      const rx = new RegExp(escapeRegex(req.query.q.trim()), 'i');
      query.$or = [{ name: rx }, { email: rx }];
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password -__v')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(query),
    ]);

    return paginatedResponse(res, 200, 'Users fetched successfully.', users, {
      total,
      page,
      limit,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update a user's role between farmer and advisor (Admin only)
 * @route   PATCH /api/v1/users/:id/role
 * @access  Private (Admin)
 */
export const updateUserRole = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (id === req.user._id.toString()) {
      return errorResponse(res, 400, 'Administrators cannot change their own role.');
    }

    const targetUser = await User.findById(id).select('-password');
    if (!targetUser) {
      return errorResponse(res, 404, 'User not found.');
    }

    if (targetUser.role === 'admin') {
      return errorResponse(res, 400, 'Admin accounts cannot be modified through this endpoint.');
    }

    targetUser.role = role;
    await targetUser.save();

    return successResponse(res, 200, 'User role updated successfully.', {
      user: {
        _id: targetUser._id,
        id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        isActive: targetUser.isActive,
        createdAt: targetUser.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
};
