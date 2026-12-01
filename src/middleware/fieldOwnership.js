import Field from '../models/Field.js';
import { errorResponse } from '../utils/apiResponse.js';

/**
 * Verify that the target field exists and belongs to the authenticated user (or user is admin).
 */
export const verifyFieldOwnership = async (req, res, next) => {
  try {
    const fieldId = req.params.fieldId || req.body.fieldId;

    if (!fieldId) {
      return errorResponse(res, 400, 'fieldId parameter is required.');
    }

    const field = await Field.findById(fieldId);
    if (!field) {
      return errorResponse(res, 404, `Field not found with ID ${fieldId}.`);
    }

    const isOwner = field.owner && field.owner.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';
    const isAdvisorRead = req.user.role === 'advisor' && req.method === 'GET';

    if (!isOwner && !isAdmin && !isAdvisorRead) {
      return errorResponse(
        res,
        403,
        'Access denied: You do not have permission to access or modify records for this field.'
      );
    }

    req.field = field;
    next();
  } catch (error) {
    next(error);
  }
};
