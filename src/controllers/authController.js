import User from '../models/User.js';
import Farm from '../models/Farm.js';
import { signToken } from '../utils/jwt.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';

/**
 * @desc    Register a new farmer account (self-registration always creates farmer)
 * @route   POST /api/v1/auth/signup
 * @access  Public
 */
export const signup = async (req, res, next) => {
  try {
    const { name, email, password, phone, preferences } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return errorResponse(res, 409, 'An account with this email address already exists.');
    }

    // Only farmers may self-register; any role in request body is ignored
    const userRole = 'farmer';

    const sanitizedPreferences = {
      language:
        typeof preferences?.language === 'string' && preferences.language.trim()
          ? preferences.language.trim()
          : 'en',
      unitSystem: ['metric', 'imperial'].includes(preferences?.unitSystem)
        ? preferences.unitSystem
        : 'metric',
    };

    const user = await User.create({
      name,
      email,
      password,
      role: userRole,
      phone: phone || '',
      preferences: sanitizedPreferences,
      lastLogin: new Date(),
    });

    const token = signToken({ id: user._id, role: user.role, email: user.email });

    // Provision a default farm for newly registered farmers so fields can be created immediately
    let defaultFarm = null;
    if (user.role === 'farmer') {
      defaultFarm = await Farm.create({
        name: `${user.name}'s Farm`,
        owner: user._id,
        description: 'Default farm holding created upon registration.',
      });
    }

    return successResponse(
      res,
      201,
      'User registered successfully.',
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          preferences: user.preferences,
          createdAt: user.createdAt,
        },
        farm: defaultFarm,
        token,
      }
    );
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Authenticate user & return JWT token
 * @route   POST /api/v1/auth/login
 * @access  Public
 */
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Explicitly select password field which is set to select: false in schema
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return errorResponse(res, 401, 'Invalid email or password.');
    }

    if (!user.isActive) {
      return errorResponse(res, 403, 'Your account has been deactivated. Please contact support.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 401, 'Invalid email or password.');
    }

    // Update last login timestamp
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken({ id: user._id, role: user.role, email: user.email });

    return successResponse(
      res,
      200,
      'Login successful.',
      {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          preferences: user.preferences,
          lastLogin: user.lastLogin,
        },
        token,
      }
    );
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get currently logged in user profile
 * @route   GET /api/v1/auth/me
 * @access  Private (Authenticated)
 */
export const getProfile = async (req, res, next) => {
  try {
    return successResponse(res, 200, 'Profile retrieved successfully.', {
      user: req.user,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update user profile details
 * @route   PUT /api/v1/auth/me
 * @access  Private (Authenticated)
 */
export const updateProfile = async (req, res, next) => {
  try {
    const { name, phone, preferences } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return errorResponse(res, 404, 'User not found.');
    }

    if (name) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (preferences && typeof preferences === 'object') {
      if (typeof preferences.language === 'string' && preferences.language.trim()) {
        user.preferences.language = preferences.language.trim();
      }
      if (['metric', 'imperial'].includes(preferences.unitSystem)) {
        user.preferences.unitSystem = preferences.unitSystem;
      }
    }

    const updatedUser = await user.save();

    return successResponse(res, 200, 'Profile updated successfully.', {
      user: {
        id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        phone: updatedUser.phone,
        preferences: updatedUser.preferences,
        updatedAt: updatedUser.updatedAt,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Change user password
 * @route   PUT /api/v1/auth/change-password
 * @access  Private (Authenticated)
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return errorResponse(res, 404, 'User not found.');
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return errorResponse(res, 400, 'Current password provided is incorrect.');
    }

    if (currentPassword === newPassword) {
      return errorResponse(res, 400, 'New password cannot be the same as current password.');
    }

    user.password = newPassword;
    await user.save();

    return successResponse(res, 200, 'Password changed successfully. Please use your new password next time you log in.');
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Logout user / acknowledge token invalidation
 * @route   POST /api/v1/auth/logout
 * @access  Private
 */
export const logout = async (req, res, next) => {
  try {
    return successResponse(res, 200, 'Logout successful. Token cleared.');
  } catch (err) {
    next(err);
  }
};

