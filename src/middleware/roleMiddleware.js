import { errorResponse } from '../utils/apiResponse.js';

/**
 * Role-Based Access Control (RBAC) Middleware
 * @param  {...string} allowedRoles - Array of allowed roles (e.g., 'farmer', 'advisor', 'admin')
 */
export const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 401, 'Unauthorized. Please authenticate first.');
    }

    if (!allowedRoles.includes(req.user.role)) {
      return errorResponse(
        res,
        403,
        `Forbidden: Role '${req.user.role}' is not authorized to access this resource. Allowed roles: [${allowedRoles.join(', ')}]`
      );
    }

    next();
  };
};

/**
 * Resource Ownership Verification Middleware Helper
 * Verifies that the requesting user owns the target resource or is an admin.
 * @param {Function} getResourceOwnerId - Callback receiving req that returns owner's ObjectId string
 */
export const verifyOwnershipOrAdmin = (getResourceOwnerId) => {
  return async (req, res, next) => {
    try {
      if (req.user.role === 'admin') {
        return next();
      }

      const ownerId = await getResourceOwnerId(req);
      if (!ownerId) {
        return errorResponse(res, 404, 'Resource not found');
      }

      if (ownerId.toString() !== req.user._id.toString()) {
        return errorResponse(
          res,
          403,
          'Access forbidden: You do not have permission to modify or access this resource.'
        );
      }

      next();
    } catch (err) {
      next(err);
    }
  };
};

