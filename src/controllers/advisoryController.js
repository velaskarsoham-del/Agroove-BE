import Advisory from '../models/Advisory.js';
import Field, { VALID_SOIL_TYPES } from '../models/Field.js';
import { errorResponse } from '../utils/apiResponse.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeLowerList = (items = []) => {
  if (!Array.isArray(items)) return [];
  return Array.from(
    new Set(
      items
        .map((item) => String(item || '').trim().toLowerCase())
        .filter(Boolean)
    )
  );
};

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

const buildAdvisoryFilter = ({ category, crop, soil, q, search, published }) => {
  const query = {};
  if (typeof published === 'boolean') {
    query.isPublished = published;
  }
  if (category) {
    query.category = category;
  }
  if (crop && crop.trim()) {
    query.cropTypes = { $regex: new RegExp(`^${escapeRegex(crop.trim())}$`, 'i') };
  }
  if (soil && soil.trim()) {
    query.soilTypes = { $in: normalizeSoilVariants(soil) };
  }
  const searchTerm = (q || search || '').trim();
  if (searchTerm) {
    const rx = new RegExp(escapeRegex(searchTerm), 'i');
    query.$or = [
      { title: rx },
      { summary: rx },
      { content: rx },
      { tags: rx },
    ];
  }
  return query;
};

/**
 * @desc    Get published advisories (with optional crop, soil, category, q filters) (FR-04)
 * @route   GET /api/v1/advisories
 * @access  Private (Farmer / Advisor / Admin)
 */
export const getAdvisories = async (req, res, next) => {
  try {
    const { crop, soil, category, search, q, page = 1, limit = 20 } = req.query;

    const query = buildAdvisoryFilter({
      category,
      crop,
      soil,
      q,
      search,
      published: true,
    });

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 20), 100);
    const skip = (parsedPage - 1) * parsedLimit;

    const [advisories, total] = await Promise.all([
      Advisory.find(query)
        .populate('authorId', 'name email role')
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
 * @access  Private (Field Owner Farmer / Admin)
 */
export const getContextualAdvisory = async (req, res, next) => {
  try {
    const { fieldId } = req.params;

    const field = await Field.findById(fieldId);
    if (!field) {
      return errorResponse(res, 404, `Field not found with ID ${fieldId}`);
    }

    const isOwner = field.owner && field.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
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
 * @desc    Get single published advisory by ID
 * @route   GET /api/v1/advisories/:id
 * @access  Private (Farmer sees published only; Admin/Advisor can see)
 */
export const getAdvisoryById = async (req, res, next) => {
  try {
    const advisory = await Advisory.findById(req.params.id).populate('authorId', 'name email role');

    if (!advisory || (req.user.role === 'farmer' && !advisory.isPublished)) {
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
 * @desc    List all advisories including unpublished drafts (Admin / Advisor)
 * @route   GET /api/v1/advisories/admin
 * @access  Private (Admin / Advisor)
 */
export const getAdminAdvisories = async (req, res, next) => {
  try {
    const { category, crop, soil, published, q, search, page = 1, limit = 20 } = req.query;

    const publishedFilter =
      published === 'true' ? true : published === 'false' ? false : undefined;

    const query = buildAdvisoryFilter({
      category,
      crop,
      soil,
      q,
      search,
      published: publishedFilter,
    });

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 20), 100);
    const skip = (parsedPage - 1) * parsedLimit;

    const [advisories, total] = await Promise.all([
      Advisory.find(query)
        .populate('authorId', 'name email role')
        .sort({ updatedAt: -1, createdAt: -1 })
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
 * @desc    Get single advisory regardless of publish status (Admin / Advisor)
 * @route   GET /api/v1/advisories/admin/:id
 * @access  Private (Admin / Advisor)
 */
export const getAdminAdvisoryById = async (req, res, next) => {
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
      isPublished = false,
      tags = [],
    } = req.body;

    // Advisors can only create drafts; admins may publish immediately
    const finalIsPublished = req.user.role === 'advisor' ? false : Boolean(isPublished);

    const advisory = await Advisory.create({
      title,
      category,
      cropTypes: normalizeLowerList(cropTypes),
      soilTypes: normalizeLowerList(soilTypes),
      summary,
      content,
      images,
      severityLevel: severityLevel || 'advisory',
      isPublished: finalIsPublished,
      tags: normalizeLowerList(tags),
      authorId: req.user._id,
    });

    await advisory.populate('authorId', 'name email role');

    res.status(201).json({
      success: true,
      message:
        req.user.role === 'advisor'
          ? 'Advisory saved as draft for admin review'
          : 'Advisory content successfully created',
      data: advisory,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update advisory guidance article
 * @route   PUT /api/v1/advisories/admin/:id
 * @access  Private (Admin any; Advisor own only)
 */
export const updateAdvisory = async (req, res, next) => {
  try {
    const advisory = await Advisory.findById(req.params.id);

    if (!advisory) {
      return errorResponse(res, 404, 'Advisory guidance not found');
    }

    if (
      req.user.role === 'advisor' &&
      advisory.authorId.toString() !== req.user._id.toString()
    ) {
      return errorResponse(res, 403, 'Forbidden: Advisors can only edit their own advisories.');
    }

    const {
      title,
      category,
      cropTypes,
      soilTypes,
      summary,
      content,
      images,
      severityLevel,
      isPublished,
      tags,
    } = req.body;

    if (title !== undefined) advisory.title = title;
    if (category !== undefined) advisory.category = category;
    if (cropTypes !== undefined) advisory.cropTypes = normalizeLowerList(cropTypes);
    if (soilTypes !== undefined) advisory.soilTypes = normalizeLowerList(soilTypes);
    if (summary !== undefined) advisory.summary = summary;
    if (content !== undefined) advisory.content = content;
    if (images !== undefined) advisory.images = images;
    if (severityLevel !== undefined) advisory.severityLevel = severityLevel;
    if (tags !== undefined) advisory.tags = normalizeLowerList(tags);

    let revertedToDraft = false;
    if (req.user.role === 'admin') {
      if (isPublished !== undefined) {
        advisory.isPublished = Boolean(isPublished);
      }
    } else if (req.user.role === 'advisor' && advisory.isPublished) {
      // Editing a previously published advisory reverts it to draft for admin re-approval
      advisory.isPublished = false;
      revertedToDraft = true;
    }

    await advisory.save();
    await advisory.populate('authorId', 'name email role');

    res.status(200).json({
      success: true,
      revertedToDraft,
      message: revertedToDraft
        ? 'Advisory updated and reverted to draft; an admin must re-publish it.'
        : 'Advisory content updated successfully',
      data: advisory,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Publish or unpublish an advisory (Admin only)
 * @route   PATCH /api/v1/advisories/admin/:id/publish
 * @access  Private (Admin Only)
 */
export const togglePublishAdvisory = async (req, res, next) => {
  try {
    const advisory = await Advisory.findById(req.params.id);

    if (!advisory) {
      return errorResponse(res, 404, 'Advisory guidance not found');
    }

    advisory.isPublished = Boolean(req.body.isPublished);
    await advisory.save();
    await advisory.populate('authorId', 'name email role');

    res.status(200).json({
      success: true,
      message: advisory.isPublished
        ? 'Advisory published and visible to farmers'
        : 'Advisory unpublished and returned to draft',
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
    const [totalCount, publishedCount, byCategory, bySeverity] = await Promise.all([
      Advisory.countDocuments(),
      Advisory.countDocuments({ isPublished: true }),
      Advisory.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Advisory.aggregate([{ $group: { _id: '$severityLevel', count: { $sum: 1 } } }]),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalCount,
        publishedCount,
        draftCount: totalCount - publishedCount,
        byCategory,
        bySeverity,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Return canonical advisory authoring options (soil types from Field model)
 * @route   GET /api/v1/advisories/admin/options
 * @access  Private (Admin / Advisor)
 */
export const getAdvisoryOptions = async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      soilTypes: VALID_SOIL_TYPES,
      categories: ['crop_care', 'pest_indicator', 'fertiliser_tips', 'general'],
      severityLevels: ['info', 'advisory', 'warning', 'critical'],
    },
  });
};
