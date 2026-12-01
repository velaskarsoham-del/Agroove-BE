import Activity from '../models/Activity.js';
import { errorResponse } from '../utils/apiResponse.js';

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

    const query = req.user.role === 'admin' || req.user.role === 'advisor'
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

    const filter = { fieldId };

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
      req.user.role !== 'admin' &&
      req.user.role !== 'advisor'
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

    if (activity.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return errorResponse(res, 403, 'Not authorized to edit this activity.');
    }

    const { fieldId, activityType, date, notes, details } = req.body;
    const updates = {};

    if (fieldId) updates.fieldId = fieldId;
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

    if (activity.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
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
 * @access  Private (Farmer / Advisor / Admin)
 */
export const getActivityTimeline = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin' || req.user.role === 'advisor'
      ? {}
      : { userId: req.user._id };
    const { year, type } = req.query;

    if (type) {
      query.activityType = type;
    }

    if (year) {
      const startOfYear = new Date(`${year}-01-01T00:00:00.000Z`);
      const endOfYear = new Date(`${year}-12-31T23:59:59.999Z`);
      query.date = { $gte: startOfYear, $lte: endOfYear };
    }

    const timeline = await Activity.find(query)
      .sort({ date: -1, createdAt: -1 })
      .populate('fieldId', 'name mainCrop soilType area')
      .limit(100);

    res.status(200).json({
      success: true,
      count: timeline.length,
      data: timeline,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get yield summaries across harvests (FR-08)
 * @route   GET /api/v1/activities/yield-summary
 * @access  Private (Farmer / Advisor / Admin)
 */
export const getYieldSummary = async (req, res, next) => {
  try {
    const userMatch = req.user.role === 'admin' || req.user.role === 'advisor'
      ? {}
      : { userId: req.user._id };

    const summaries = await Activity.aggregate([
      {
        $match: {
          ...userMatch,
          activityType: 'harvest',
          'details.yieldQuantity': { $gt: 0 },
        },
      },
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
        $group: {
          _id: '$field.mainCrop',
          totalYieldKg: { $sum: '$details.yieldQuantity' },
          harvestCount: { $sum: 1 },
          averageYieldKg: { $avg: '$details.yieldQuantity' },
          fieldsInvolved: { $addToSet: '$field.name' },
        },
      },
      {
        $project: {
          crop: '$_id',
          totalYieldKg: { $round: ['$totalYieldKg', 2] },
          harvestCount: 1,
          averageYieldKg: { $round: ['$averageYieldKg', 2] },
          fieldsInvolved: 1,
          _id: 0,
        },
      },
      { $sort: { totalYieldKg: -1 } },
    ]);

    res.status(200).json({
      success: true,
      data: summaries,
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
    const query = req.user.role === 'admin' || req.user.role === 'advisor'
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
      act.fieldId ? `"${act.fieldId.name.replace(/"/g, '""')}"` : 'N/A',
      act.fieldId ? `"${act.fieldId.mainCrop}"` : 'N/A',
      act.fieldId ? `"${act.fieldId.soilType}"` : 'N/A',
      act.fieldId ? act.fieldId.area : 'N/A',
      act.activityType,
      act.date ? new Date(act.date).toISOString().split('T')[0] : '',
      `"${(act.notes || '').replace(/"/g, '""')}"`,
      act.details && act.details.yieldQuantity !== undefined ? act.details.yieldQuantity : '',
      act.details && act.details.yieldUnit ? act.details.yieldUnit : '',
      act.createdAt ? new Date(act.createdAt).toISOString() : '',
    ]);

    const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="agrove_activities_export.csv"');
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};
