const Field = require('../models/Field');
const Activity = require('../models/Activity');

// @desc    Register a new field (FR-02, AC-01)
// @route   POST /api/fields
// @access  Private (Farmer)
exports.createField = async (req, res, next) => {
  try {
    const { name, areaHectares, mainCrop, soilType, locationDescription } = req.body;

    const field = await Field.create({
      name,
      areaHectares,
      mainCrop,
      soilType,
      locationDescription,
      userId: req.user._id
    });

    res.status(201).json({
      success: true,
      message: 'Field successfully registered',
      data: field
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all fields for the authenticated farmer (FR-02)
// @route   GET /api/fields
// @access  Private (Farmer)
exports.getFields = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin' ? {} : { userId: req.user._id };
    const fields = await Field.find(query).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: fields.length,
      data: fields
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single field by ID
// @route   GET /api/fields/:id
// @access  Private (Owner / Admin)
exports.getFieldById = async (req, res, next) => {
  try {
    const field = await Field.findById(req.params.id);

    if (!field) {
      return res.status(404).json({
        success: false,
        message: 'Field not found'
      });
    }

    if (field.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this field'
      });
    }

    // Include quick count of recent activities
    const activityCount = await Activity.countDocuments({ fieldId: field._id });

    res.status(200).json({
      success: true,
      data: {
        ...field.toObject(),
        activityCount
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update field details
// @route   PUT /api/fields/:id
// @access  Private (Owner / Admin)
exports.updateField = async (req, res, next) => {
  try {
    let field = await Field.findById(req.params.id);

    if (!field) {
      return res.status(404).json({
        success: false,
        message: 'Field not found'
      });
    }

    if (field.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this field'
      });
    }

    field = await Field.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      message: 'Field updated successfully',
      data: field
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete field and all linked activities
// @route   DELETE /api/fields/:id
// @access  Private (Owner / Admin)
exports.deleteField = async (req, res, next) => {
  try {
    const field = await Field.findById(req.params.id);

    if (!field) {
      return res.status(404).json({
        success: false,
        message: 'Field not found'
      });
    }

    if (field.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this field'
      });
    }

    // Cascade delete activities
    await Activity.deleteMany({ fieldId: field._id });
    await field.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Field and all associated activity records deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};
