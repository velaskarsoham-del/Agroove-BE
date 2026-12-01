import Activity from '../models/Activity.js';
import Field from '../models/Field.js';
import { errorResponse } from '../utils/apiResponse.js';
import { buildCsv } from '../utils/csv.js';
import { buildYieldKgExpression } from '../utils/yield.js';

/**
 * @desc    Create new activity entry for a field (FR-03, AC-02)
 * @route   POST /api/v1/fields/:fieldId/activities  OR  POST /api/v1/activities
 * @access  Private (Field Owner / Admin)
 */
export const createActivity = async (req, res, next) => {
  try {
    const fieldId = req.params.fieldId || req.body.fieldId;
    const { activityType, date, notes, details } = req.body;

    const activity = await Activity.create({
      fieldId,
      userId: req.user._id,
      activityType,
      date: date || Date.now(),
      notes: notes || '',
      details: details || {},
    });

    await activity.populate('fieldId', 'name mainCrop soilType area');

    res.status(201).json({
      success: true,
      message: `${activityType.charAt(0).toUpperCase() + activityType.slice(1)} activity logged successfully`,
      data: activity,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all activities across user's fields (with optional filters)
 * @route   GET /api/v1/activities
 * @access  Private (Farmer / Advisor / Admin)
 */
export const getActivities = async (req, res, next) => {
  try {
    const { type, fieldId, year, startDate, endDate, page = 1, limit = 100 } = req.query;

    const query = req.user.role === 'admin'
      ? {}
      : { userId: req.user._id };

    if (type) query.activityType = type;
    if (fieldId) query.fieldId = fieldId;

    if (year) {
      query.date = {
        $gte: new Date(`${year}-01-01T00:00:00.000Z`),
        $lte: new Date(`${year}-12-31T23:59:59.999Z`),
      };
    } else if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 100), 200);
    const skip = (parsedPage - 1) * parsedLimit;

    const [activities, total] = await Promise.all([
      Activity.find(query)
        .populate('fieldId', 'name mainCrop soilType area')
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit),
      Activity.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: activities.length,
      total,
      page: parsedPage,
      totalPages: Math.ceil(total / parsedLimit) || 1,
      data: activities,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all activities for a specific field (FR-03, AC-02)
 * @route   GET /api/v1/fields/:fieldId/activities
 * @access  Private (Field Owner / Advisor / Admin)
 */
export const getFieldActivities = async (req, res, next) => {
  try {
    const { fieldId } = req.params;
    const { type, startDate, endDate, page = 1, limit = 50 } = req.query;

    const filter = req.user.role === 'admin'
      ? { fieldId }
      : { fieldId, userId: req.user._id };

    if (type) {
      filter.activityType = type;
    }

    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 50), 200);
    const skip = (parsedPage - 1) * parsedLimit;

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .populate('fieldId', 'name mainCrop soilType area')
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(parsedLimit),
      Activity.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: activities.length,
      total,
      page: parsedPage,
      totalPages: Math.ceil(total / parsedLimit) || 1,
      data: activities,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get a single activity by ID
 * @route   GET /api/v1/activities/:id
 * @access  Private (Owner / Advisor / Admin)
 */
export const getActivityById = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id)
      .populate('fieldId', 'name mainCrop soilType area');

    if (!activity) {
      return errorResponse(res, 404, 'Activity record not found.');
    }

    if (
      activity.userId.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return errorResponse(res, 403, 'Not authorized to view this activity.');
    }

    res.status(200).json({
      success: true,
      data: activity,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an activity entry (FR-03, AC-03)
 * @route   PUT /api/v1/activities/:id
 * @access  Private (Owner / Admin)
 */
export const updateActivity = async (req, res, next) => {
  try {
    let activity = await Activity.findById(req.params.id);

    if (!activity) {
      return errorResponse(res, 404, 'Activity record not found.');
    }

    if (activity.userId.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Not authorized to edit this activity.');
    }

    const { fieldId, activityType, date, notes, details } = req.body;
    const updates = {};

    if (fieldId && fieldId.toString() !== activity.fieldId.toString()) {
      const targetField = await Field.findById(fieldId);
      if (!targetField) {
        return errorResponse(res, 404, `Field not found with ID ${fieldId}.`);
      }
      if (targetField.owner.toString() !== req.user._id.toString()) {
        return errorResponse(res, 403, 'Not authorized to move activity to this field.');
      }
      updates.fieldId = fieldId;
    }
    if (activityType) updates.activityType = activityType;
    if (date) updates.date = date;
    if (notes !== undefined) updates.notes = notes;
    if (details) {
      updates.details = {
        ...(activity.details ? activity.details.toObject() : {}),
        ...details,
      };
    }

    activity = await Activity.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    }).populate('fieldId', 'name mainCrop soilType area');

    res.status(200).json({
      success: true,
      message: 'Activity updated successfully',
      data: activity,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an activity entry (FR-03, AC-03)
 * @route   DELETE /api/v1/activities/:id
 * @access  Private (Owner / Admin)
 */
export const deleteActivity = async (req, res, next) => {
  try {
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
      return errorResponse(res, 404, 'Activity record not found.');
    }

    if (activity.userId.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Not authorized to delete this activity.');
    }

    await activity.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Activity record deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get seasonal activity timeline across all owned fields (FR-07)
 * @route   GET /api/v1/activities/timeline
 * @access  Private (Farmer / Admin)
 */
export const getActivityTimeline = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin'
      ? {}
      : { userId: req.user._id };
    const {
      fieldId,
      type,
      from,
      to,
      startDate,
      endDate,
      year,
      order = 'desc',
      page = 1,
      limit = 20,
    } = req.query;

    if (fieldId) {
      query.fieldId = fieldId;
    }

    if (type) {
      const types = String(type)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (types.length === 1) {
        query.activityType = types[0];
      } else if (types.length > 1) {
        query.activityType = { $in: types };
      }
    }

    const fromBound = from || startDate;
    const toBound = to || endDate;
    if (fromBound || toBound) {
      query.date = {};
      if (fromBound) query.date.$gte = parseDateBound(fromBound, false);
      if (toBound) query.date.$lte = parseDateBound(toBound, true);
    } else if (year) {
      const startOfYear = new Date(`${year}-01-01T00:00:00.000Z`);
      const endOfYear = new Date(`${year}-12-31T23:59:59.999Z`);
      query.date = { $gte: startOfYear, $lte: endOfYear };
    }

    const sortDir = order === 'asc' ? 1 : -1;
    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 20), 100);
    const skip = (parsedPage - 1) * parsedLimit;

    const [timeline, total] = await Promise.all([
      Activity.find(query)
        .sort({ date: sortDir, createdAt: sortDir })
        .populate('fieldId', 'name mainCrop soilType area')
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      Activity.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      count: timeline.length,
      data: timeline,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        pages: Math.ceil(total / parsedLimit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

const parseDateBound = (value, isEnd = false) => {
  if (!value) return null;
  if (isEnd && /^\d{4}-\d{2}-\d{2}$/.test(String(value).trim())) {
    return new Date(`${String(value).trim()}T23:59:59.999Z`);
  }
  return new Date(value);
};

/**
 * @desc    Get yield summaries across harvests with unit normalization & per-ha metrics (FR-08)
 * @route   GET /api/v1/activities/yield-summary
 * @access  Private (Farmer / Admin)
 */
export const getYieldSummary = async (req, res, next) => {
  try {
    const { from, to, groupBy = 'crop' } = req.query;
    const userMatch = req.user.role === 'admin' ? {} : { userId: req.user._id };

    const matchStage = {
      ...userMatch,
      activityType: 'harvest',
      'details.yieldQuantity': { $gt: 0 },
    };

    if (from || to) {
      matchStage.date = {};
      if (from) matchStage.date.$gte = parseDateBound(from, false);
      if (to) matchStage.date.$lte = parseDateBound(to, true);
    }

    const perFieldDocs = await Activity.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'fields',
          localField: 'fieldId',
          foreignField: '_id',
          as: 'field',
        },
      },
      { $unwind: '$field' },
      {
        $addFields: {
          yieldKg: buildYieldKgExpression(),
        },
      },
      {
        $group: {
          _id: '$field._id',
          fieldName: { $first: '$field.name' },
          crop: { $first: '$field.mainCrop' },
          areaHa: { $first: { $ifNull: ['$field.area', 0] } },
          totalYieldKg: { $sum: '$yieldKg' },
          harvestCount: { $sum: 1 },
        },
      },
    ]);

    const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
    const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;

    const cropMap = new Map();
    for (const doc of perFieldDocs) {
      const rawCrop = (doc.crop || 'other').trim();
      const key = rawCrop.toLowerCase();
      const existing = cropMap.get(key) || {
        key,
        crop: rawCrop,
        totalYieldKg: 0,
        harvestCount: 0,
        areaHa: 0,
        fieldsInvolved: [],
      };
      existing.totalYieldKg += doc.totalYieldKg;
      existing.harvestCount += doc.harvestCount;
      existing.areaHa += Number(doc.areaHa || 0);
      if (doc.fieldName && !existing.fieldsInvolved.includes(doc.fieldName)) {
        existing.fieldsInvolved.push(doc.fieldName);
      }
      cropMap.set(key, existing);
    }

    const cropGroups = Array.from(cropMap.values())
      .map((g) => {
        const totalYieldKg = round2(g.totalYieldKg);
        const areaHa = round2(g.areaHa);
        return {
          key: g.key,
          crop: g.crop,
          totalYieldKg,
          harvestCount: g.harvestCount,
          areaHa,
          yieldPerHaKg: areaHa > 0 ? round1(totalYieldKg / areaHa) : 0,
          fieldsInvolved: g.fieldsInvolved,
        };
      })
      .sort((a, b) => b.totalYieldKg - a.totalYieldKg);

    const fieldGroups = perFieldDocs
      .map((doc) => {
        const totalYieldKg = round2(doc.totalYieldKg);
        const areaHa = round2(doc.areaHa);
        return {
          key: String(doc._id),
          fieldId: doc._id,
          fieldName: doc.fieldName,
          crop: doc.crop,
          totalYieldKg,
          harvestCount: doc.harvestCount,
          areaHa,
          yieldPerHaKg: areaHa > 0 ? round1(totalYieldKg / areaHa) : 0,
          fieldsInvolved: doc.fieldName ? [doc.fieldName] : [],
        };
      })
      .sort((a, b) => b.totalYieldKg - a.totalYieldKg);

    const totalYieldKg = round2(perFieldDocs.reduce((sum, d) => sum + d.totalYieldKg, 0));
    const harvestCount = perFieldDocs.reduce((sum, d) => sum + d.harvestCount, 0);
    const harvestedAreaHa = round2(perFieldDocs.reduce((sum, d) => sum + Number(d.areaHa || 0), 0));
    const avgYieldPerHaKg = harvestedAreaHa > 0 ? round1(totalYieldKg / harvestedAreaHa) : 0;
    const topCrop = cropGroups.length > 0 ? cropGroups[0].crop : null;

    const groups = groupBy === 'field' ? fieldGroups : cropGroups;

    res.status(200).json({
      success: true,
      data: {
        totals: {
          totalYieldKg,
          harvestCount,
          harvestedAreaHa,
          avgYieldPerHaKg,
          topCrop,
        },
        groups,
        summaries: groups,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Export activities and field records as CSV (FR-09, AC-06)
 * @route   GET /api/v1/activities/export/csv
 * @access  Private (Farmer / Advisor / Admin)
 */
export const exportActivitiesCSV = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin'
      ? {}
      : { userId: req.user._id };

    const activities = await Activity.find(query)
      .populate('fieldId', 'name mainCrop soilType area')
      .sort({ date: -1 });

    const headers = [
      'Activity_ID',
      'Field_Name',
      'Main_Crop',
      'Soil_Type',
      'Field_Area_Ha',
      'Activity_Type',
      'Date',
      'Notes',
      'Yield_Quantity',
      'Yield_Unit',
      'Created_At',
    ];

    const rows = activities.map((act) => [
      act._id,
      act.fieldId ? act.fieldId.name : 'N/A',
      act.fieldId ? act.fieldId.mainCrop : 'N/A',
      act.fieldId ? act.fieldId.soilType : 'N/A',
      act.fieldId ? act.fieldId.area : 'N/A',
      act.activityType,
      act.date ? new Date(act.date).toISOString().split('T')[0] : '',
      act.notes || '',
      act.details && act.details.yieldQuantity !== undefined ? act.details.yieldQuantity : '',
      act.details && act.details.yieldUnit ? act.details.yieldUnit : '',
      act.createdAt ? new Date(act.createdAt).toISOString() : '',
    ]);

    const csvContent = buildCsv(headers, rows);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="agrove_activities_export.csv"');
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};
