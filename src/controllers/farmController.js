import Farm from '../models/Farm.js';
import Field from '../models/Field.js';
import Activity from '../models/Activity.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/apiResponse.js';

/**
 * @desc    Create a new Farm
 * @route   POST /api/v1/farms
 * @access  Private (Farmer, Admin)
 */
export const createFarm = async (req, res, next) => {
  try {
    const { name, location, totalArea, climateZone, description } = req.body;

    const farm = await Farm.create({
      name,
      owner: req.user._id,
      location: location || {},
      totalArea: totalArea || 0,
      climateZone: climateZone || 'Tropical/Subtropical',
      description: description || '',
    });

    return successResponse(res, 201, 'Farm registered successfully.', { farm });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all farms for current user (or all if admin)
 * @route   GET /api/v1/farms
 * @access  Private
 */
export const getFarms = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = Math.min(parseInt(req.query.limit, 10) || 10, 100);
    const skip = (page - 1) * limit;

    // Admin can view all farms, farmers only see their own
    const query = req.user.role === 'admin' ? {} : { owner: req.user._id };

    if (req.query.search) {
      query.$text = { $search: req.query.search };
    }

    const [farms, total] = await Promise.all([
      Farm.find(query)
        .populate('owner', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Farm.countDocuments(query),
    ]);

    return paginatedResponse(res, 200, 'Farms fetched successfully.', farms, {
      total,
      page,
      limit,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get single farm by ID
 * @route   GET /api/v1/farms/:id
 * @access  Private
 */
export const getFarmById = async (req, res, next) => {
  try {
    const farm = await Farm.findById(req.params.id).populate('owner', 'name email phone');

    if (!farm) {
      return errorResponse(res, 404, 'Farm not found.');
    }

    // Authorization check: User must own the farm or be admin (read-only oversight)
    if (
      req.user.role !== 'admin' &&
      farm.owner._id.toString() !== req.user._id.toString()
    ) {
      return errorResponse(res, 403, 'Forbidden: You do not have permission to view this farm.');
    }

    // Include field count and total cultivated area
    const fieldStats = await Field.aggregate([
      { $match: { farm: farm._id } },
      {
        $group: {
          _id: null,
          fieldCount: { $sum: 1 },
          cultivatedArea: { $sum: '$area' },
        },
      },
    ]);

    const stats = fieldStats[0] || { fieldCount: 0, cultivatedArea: 0 };

    return successResponse(res, 200, 'Farm retrieved successfully.', {
      farm,
      stats: {
        fieldCount: stats.fieldCount,
        cultivatedArea: Number(stats.cultivatedArea.toFixed(2)),
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update a farm
 * @route   PUT /api/v1/farms/:id
 * @access  Private (Owner or Admin)
 */
export const updateFarm = async (req, res, next) => {
  try {
    const farm = await Farm.findById(req.params.id);

    if (!farm) {
      return errorResponse(res, 404, 'Farm not found.');
    }

    if (farm.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You do not have permission to update this farm.');
    }

    const { name, location, totalArea, climateZone, description, isActive } = req.body;

    if (name) farm.name = name;
    if (location && typeof location === 'object') {
      const currentLoc = farm.location ? farm.location.toObject() : {};
      const currentCoords = currentLoc.coordinates || {};
      const nextCoords =
        location.coordinates && typeof location.coordinates === 'object'
          ? {
              lat:
                location.coordinates.lat !== undefined
                  ? location.coordinates.lat
                  : currentCoords.lat,
              lng:
                location.coordinates.lng !== undefined
                  ? location.coordinates.lng
                  : currentCoords.lng,
            }
          : currentCoords;

      farm.location = {
        ...currentLoc,
        ...(location.address !== undefined ? { address: location.address } : {}),
        ...(location.city !== undefined ? { city: location.city } : {}),
        ...(location.state !== undefined ? { state: location.state } : {}),
        ...(location.country !== undefined ? { country: location.country } : {}),
        coordinates: nextCoords,
      };
    }
    if (totalArea !== undefined) farm.totalArea = totalArea;
    if (climateZone) farm.climateZone = climateZone;
    if (description !== undefined) farm.description = description;
    if (isActive !== undefined) farm.isActive = isActive;

    const updatedFarm = await farm.save();

    return successResponse(res, 200, 'Farm updated successfully.', { farm: updatedFarm });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a farm
 * @route   DELETE /api/v1/farms/:id
 * @access  Private (Owner or Admin)
 */
export const deleteFarm = async (req, res, next) => {
  try {
    const farm = await Farm.findById(req.params.id);

    if (!farm) {
      return errorResponse(res, 404, 'Farm not found.');
    }

    if (farm.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You do not have permission to delete this farm.');
    }

    // Cascade delete associated activities and fields
    const farmFields = await Field.find({ farm: farm._id }).select('_id');
    const fieldIds = farmFields.map((f) => f._id);
    if (fieldIds.length > 0) {
      await Activity.deleteMany({ fieldId: { $in: fieldIds } });
    }
    await Field.deleteMany({ farm: farm._id });
    await farm.deleteOne();

    return successResponse(res, 200, 'Farm and associated fields deleted successfully.');
  } catch (err) {
    next(err);
  }
};

