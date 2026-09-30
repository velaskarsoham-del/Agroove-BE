const Advisory = require('../models/Advisory');
const Field = require('../models/Field');

// @desc    Get all advisories (with optional crop, soil, category filters and full-text search) (FR-04)
// @route   GET /api/advisories
// @access  Public / Farmer
exports.getAdvisories = async (req, res, next) => {
  try {
    const { crop, soil, category, search, page = 1, limit = 20 } = req.query;

    const query = { isPublished: true };

    if (category) {
      query.category = category;
    }

    if (crop) {
      // Case-insensitive regex match against cropTypes array
      query.cropTypes = { $regex: new RegExp(`^${crop}$`, 'i') };
    }

    if (soil) {
      // Case-insensitive regex match against soilTypes array
      query.soilTypes = { $regex: new RegExp(`^${soil}$`, 'i') };
    }

    if (search) {
      query.$text = { $search: search };
    }

    const skip = (parseInt(page, 10) - 1) * parseInt(limit, 10);

    const [advisories, total] = await Promise.all([
      Advisory.find(query)
        .populate('authorId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit, 10)),
      Advisory.countDocuments(query)
    ]);

    res.status(200).json({
      success: true,
      count: advisories.length,
      total,
      page: parseInt(page, 10),
      totalPages: Math.ceil(total / limit),
      data: advisories
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get contextual advisory recommendations tailored to a field's main crop and soil type (FR-04, AC-04)
// @route   GET /api/advisories/contextual/:fieldId
// @access  Private (Farmer / Admin)
exports.getContextualAdvisory = async (req, res, next) => {
  try {
    const { fieldId } = req.params;

    const field = await Field.findById(fieldId);
    if (!field) {
      return res.status(404).json({
        success: false,
        message: `Field not found with ID ${fieldId}`
      });
    }

    // Ensure farmer owns the field or is admin
    if (field.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to request guidance for this field'
      });
    }

    const { mainCrop, soilType, name: fieldName } = field;

    const cropRegex = new RegExp(`^${mainCrop}$`, 'i');
    const soilRegex = new RegExp(`^${soilType}$`, 'i');

    // Contextual matching algorithm:
    // 1. Exact match on both Crop and Soil
    // 2. Match on Crop
    // 3. Match on Soil
    // 4. Universal best practices (empty cropTypes and empty soilTypes)
    const advisories = await Advisory.find({
      isPublished: true,
      $or: [
        { cropTypes: { $in: [cropRegex] }, soilTypes: { $in: [soilRegex] } },
        { cropTypes: { $in: [cropRegex] } },
        { soilTypes: { $in: [soilRegex] } },
        { cropTypes: { $size: 0 }, soilTypes: { $size: 0 } }
      ]
    }).populate('authorId', 'name');

    // Score and rank matches by relevance
    const rankedAdvisories = advisories.map(item => {
      let relevanceScore = 0;
      const cropMatch = item.cropTypes.some(c => c.toLowerCase() === mainCrop.toLowerCase());
      const soilMatch = item.soilTypes.some(s => s.toLowerCase() === soilType.toLowerCase());

      if (cropMatch && soilMatch) relevanceScore = 3;
      else if (cropMatch) relevanceScore = 2;
      else if (soilMatch) relevanceScore = 1;

      return {
        ...item.toObject(),
        relevanceScore,
        matchType: relevanceScore === 3 ? 'Exact Crop & Soil' : relevanceScore === 2 ? 'Crop Specific' : relevanceScore === 1 ? 'Soil Specific' : 'General Best Practice'
      };
    });

    rankedAdvisories.sort((a, b) => b.relevanceScore - a.relevanceScore || (b.severityLevel === 'critical' ? 1 : -1));

    res.status(200).json({
      success: true,
      fieldContext: {
        fieldId: field._id,
        fieldName,
        mainCrop,
        soilType
      },
      count: rankedAdvisories.length,
      data: rankedAdvisories
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single advisory by ID
// @route   GET /api/advisories/:id
// @access  Public / Farmer / Admin
exports.getAdvisoryById = async (req, res, next) => {
  try {
    const advisory = await Advisory.findById(req.params.id).populate('authorId', 'name email role');

    if (!advisory) {
      return res.status(404).json({
        success: false,
        message: 'Advisory guidance not found'
      });
    }

    res.status(200).json({
      success: true,
      data: advisory
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// ADMIN ENDPOINTS (FR-05: Admin Panel APIs)
// ==========================================

// @desc    Create new advisory guidance article
// @route   POST /api/admin/advisories
// @access  Private (Admin Only)
exports.createAdvisory = async (req, res, next) => {
  try {
    const {
      title,
      category,
      cropTypes = [],
      soilTypes = [],
      summary,
      content,
      images = [],
      severityLevel,
      isPublished = true,
      tags = []
    } = req.body;

    const advisory = await Advisory.create({
      title,
      category,
      cropTypes,
      soilTypes,
      summary,
      content,
      images,
      severityLevel: severityLevel || 'advisory',
      isPublished,
      tags,
      authorId: req.user._id
    });

    res.status(201).json({
      success: true,
      message: 'Advisory content successfully created',
      data: advisory
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update advisory guidance article
// @route   PUT /api/admin/advisories/:id
// @access  Private (Admin Only)
exports.updateAdvisory = async (req, res, next) => {
  try {
    let advisory = await Advisory.findById(req.params.id);

    if (!advisory) {
      return res.status(404).json({
        success: false,
        message: 'Advisory guidance not found'
      });
    }

    advisory = await Advisory.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    }).populate('authorId', 'name email');

    res.status(200).json({
      success: true,
      message: 'Advisory content updated successfully',
      data: advisory
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete advisory guidance article
// @route   DELETE /api/admin/advisories/:id
// @access  Private (Admin Only)
exports.deleteAdvisory = async (req, res, next) => {
  try {
    const advisory = await Advisory.findById(req.params.id);

    if (!advisory) {
      return res.status(404).json({
        success: false,
        message: 'Advisory guidance not found'
      });
    }

    await advisory.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Advisory content deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Admin metrics for advisory portal
// @route   GET /api/admin/advisories/metrics
// @access  Private (Admin Only)
exports.getAdvisoryMetrics = async (req, res, next) => {
  try {
    const [totalCount, byCategory, bySeverity] = await Promise.all([
      Advisory.countDocuments(),
      Advisory.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]),
      Advisory.aggregate([
        { $group: { _id: '$severityLevel', count: { $sum: 1 } } }
      ])
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalCount,
        byCategory,
        bySeverity
      }
    });
  } catch (error) {
    next(error);
  }
};
