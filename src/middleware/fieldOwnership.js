const Field = require('../models/Field');

// Verify that the field exists and belongs to the authenticated user
exports.verifyFieldOwnership = async (req, res, next) => {
  try {
    const fieldId = req.params.fieldId || req.body.fieldId;

    if (!fieldId) {
      return res.status(400).json({
        success: false,
        message: 'fieldId parameter is required'
      });
    }

    const field = await Field.findById(fieldId);

    if (!field) {
      return res.status(404).json({
        success: false,
        message: `Field not found with ID ${fieldId}`
      });
    }

    // Admins have overarching operational view; farmers only have access to their own fields
    if (field.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied: You do not have permission to access or modify records for this field'
      });
    }

    // Attach verified field instance to request object to avoid duplicate DB lookups downstream
    req.field = field;
    next();
  } catch (error) {
    next(error);
  }
};
