import Advisory from '../models/Advisory.js';
import Field from '../models/Field.js';
import { errorResponse } from '../utils/apiResponse.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeSoilVariants = (soilType = '') => {
  const s = soilType.trim();
  const variants = new Set([s]);
  if (s.toLowerCase().endsWith(' soil')) {
    variants.add(s.slice(0, -5).trim());
  } else if (['alluvial', 'sandy', 'black', 'red', 'laterite'].includes(s.toLowerCase())) {
    variants.add(`${s} Soil`);
  }
  if (s.toLowerCase() === 'loam') variants.add('Loamy');
  if (s.toLowerCase() === 'loamy') variants.add('Loam');
  return Array.from(variants).map((v) => new RegExp(`^${escapeRegex(v)}$`, 'i'));
};

/**
 * @desc    Get all advisories (with optional crop, soil, category filters and full-text search) (FR-04)
 * @route   GET /api/v1/advisories
 * @access  Public / Farmer
 */
export const getAdvisories = async (req, res, next) => {
  try {
    const { crop, soil, category, search, page = 1, limit = 20 } = req.query;

    const query = { isPublished: true };

    if (category) {
      query.category = category;
    }

    if (crop) {
      query.cropTypes = { $regex: new RegExp(`^${escapeRegex(crop)}$`, 'i') };
    }

    if (soil) {
      query.soilTypes = { $in: normalizeSoilVariants(soil) };
    }

    if (search) {
      query.$text = { $search: search };
    }

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 20), 100);
    const skip = (parsedPage - 1) * parsedLimit;

    const [advisories, total] = await Promise.all([
      Advisory.find(query)
        .populate('authorId', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit),
      Advisory.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: advisories.length,
      total,
      page: parsedPage,
      totalPages: Math.ceil(total / parsedLimit) || 1,
      data: advisories,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get contextual advisory recommendations tailored to a field's main crop and soil type (FR-04, AC-04)
 * @route   GET /api/v1/advisories/contextual/:fieldId
 * @access  Private (Farmer / Advisor / Admin)
 */
export const getContextualAdvisory = async (req, res, next) => {
  try {
    const { fieldId } = req.params;

    const field = await Field.findById(fieldId);
    if (!field) {
      return errorResponse(res, 404, `Field not found with ID ${fieldId}`);
    }

    const isOwner = field.owner && field.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin' && req.user.role !== 'advisor') {
      return errorResponse(res, 403, 'Not authorized to request guidance for this field');
    }

    const { mainCrop, soilType, name: fieldName } = field;

    const cropRegex = new RegExp(`^${escapeRegex(mainCrop)}$`, 'i');
    const soilRegexes = normalizeSoilVariants(soilType);

    const advisories = await Advisory.find({
      isPublished: true,
      $or: [
        { cropTypes: { $in: [cropRegex] }, soilTypes: { $in: soilRegexes } },
        { cropTypes: { $in: [cropRegex] } },
        { soilTypes: { $in: soilRegexes } },
        { cropTypes: { $size: 0 }, soilTypes: { $size: 0 } },
      ],
    }).populate('authorId', 'name');

    const rankedAdvisories = advisories.map((item) => {
      const cropMatch = item.cropTypes.some((c) => cropRegex.test(c));
      const soilMatch = item.soilTypes.some((s) => soilRegexes.some((rx) => rx.test(s)));

      let relevanceScore = 0;
      if (cropMatch && soilMatch) relevanceScore = 3;
      else if (cropMatch) relevanceScore = 2;
      else if (soilMatch) relevanceScore = 1;

      return {
        ...item.toObject(),
        relevanceScore,
        matchType:
          relevanceScore === 3
            ? 'Exact Crop & Soil'
            : relevanceScore === 2
              ? 'Crop Specific'
              : relevanceScore === 1
                ? 'Soil Specific'
                : 'General Best Practice',
      };
    });

    rankedAdvisories.sort((a, b) => {
      if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
      return (b.severityLevel === 'critical' ? 1 : 0) - (a.severityLevel === 'critical' ? 1 : 0);
    });

    res.status(200).json({
      success: true,
      fieldContext: {
        fieldId: field._id,
        fieldName,
        mainCrop,
        soilType,
      },
      count: rankedAdvisories.length,
      data: rankedAdvisories,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single advisory by ID
 * @route   GET /api/v1/advisories/:id
 * @access  Public / Farmer / Admin
 */
export const getAdvisoryById = async (req, res, next) => {
  try {
    const advisory = await Advisory.findById(req.params.id).populate('authorId', 'name email role');

    if (!advisory) {
      return errorResponse(res, 404, 'Advisory guidance not found');
    }

    res.status(200).json({
      success: true,
      data: advisory,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new advisory guidance article
 * @route   POST /api/v1/advisories/admin
 * @access  Private (Admin / Advisor)
 */
export const createAdvisory = async (req, res, next) => {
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
      tags = [],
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
      authorId: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Advisory content successfully created',
      data: advisory,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update advisory guidance article
 * @route   PUT /api/v1/advisories/admin/:id
 * @access  Private (Admin / Advisor)
 */
export const updateAdvisory = async (req, res, next) => {
  try {
    let advisory = await Advisory.findById(req.params.id);

    if (!advisory) {
      return errorResponse(res, 404, 'Advisory guidance not found');
    }

    advisory = await Advisory.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('authorId', 'name email');

    res.status(200).json({
      success: true,
      message: 'Advisory content updated successfully',
      data: advisory,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete advisory guidance article
 * @route   DELETE /api/v1/advisories/admin/:id
 * @access  Private (Admin Only)
 */
export const deleteAdvisory = async (req, res, next) => {
  try {
    const advisory = await Advisory.findById(req.params.id);

    if (!advisory) {
      return errorResponse(res, 404, 'Advisory guidance not found');
    }

    await advisory.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Advisory content deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Admin metrics for advisory portal
 * @route   GET /api/v1/advisories/admin/metrics
 * @access  Private (Admin / Advisor)
 */
export const getAdvisoryMetrics = async (req, res, next) => {
  try {
    const [totalCount, byCategory, bySeverity] = await Promise.all([
      Advisory.countDocuments(),
      Advisory.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Advisory.aggregate([{ $group: { _id: '$severityLevel', count: { $sum: 1 } } }]),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalCount,
        byCategory,
        bySeverity,
      },
    });
  } catch (error) {
    next(error);
  }
};
