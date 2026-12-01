import Field from '../models/Field.js';
import Farm from '../models/Farm.js';
import Activity from '../models/Activity.js';
import { successResponse, errorResponse } from '../utils/apiResponse.js';
import { buildCsv } from '../utils/csv.js';

/**
 * @desc    Create a new Field (FR-02)
 * @route   POST /api/v1/fields
 * @access  Private (Farmer, Admin)
 */
export const createField = async (req, res, next) => {
  try {
    const { name, farm: farmId, area, mainCrop, soilType, status, irrigationType, boundaries, notes } = req.body;

    // Verify Farm exists
    const farm = await Farm.findById(farmId);
    if (!farm) {
      return errorResponse(res, 404, 'Associated Farm not found.');
    }

    // Authorization: User must own the farm
    if (farm.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You can only register fields on farms you own.');
    }

    // Check for duplicate field name inside this farm
    const existingField = await Field.findOne({ farm: farmId, name: name.trim() });
    if (existingField) {
      return errorResponse(res, 409, `A field named '${name.trim()}' already exists in this farm.`);
    }

    const field = await Field.create({
      name: name.trim(),
      farm: farmId,
      owner: req.user._id,
      area: Number(area),
      mainCrop: mainCrop.trim(),
      soilType,
      status: status || 'active',
      irrigationType: irrigationType || 'Rainfed',
      boundaries: boundaries || [],
      notes: notes || '',
    });

    return successResponse(res, 201, 'Field created successfully.', { field });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all fields with filtering, pagination, and search (NFR-02 Scalability)
 * @route   GET /api/v1/fields
 * @access  Private
 */
export const getFields = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(Math.max(1, parseInt(req.query.limit, 10) || 10), 100);
    const skip = (page - 1) * limit;

    // Build query filter
    const query = {};

    // Multi-tenant isolation: Farmers only see their own fields; Admins can see all
    if (req.user.role !== 'admin') {
      query.owner = req.user._id;
    }

    // Filter by specific farm
    if (req.query.farm) {
      query.farm = req.query.farm;
    }

    // Filter by main crop (case-insensitive)
    if (req.query.mainCrop) {
      query.mainCrop = new RegExp(req.query.mainCrop, 'i');
    }

    // Filter by soil type
    if (req.query.soilType) {
      query.soilType = req.query.soilType;
    }

    // Filter by field status
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Text search if query provided
    if (req.query.search) {
      query.$text = { $search: req.query.search };
    }

    // Dynamic sorting
    const sortBy = req.query.sortBy || 'createdAt';
    const order = req.query.order === 'asc' ? 1 : -1;
    const sortOptions = { [sortBy]: order };

    // High performance query: .lean() skips full Mongoose document hydration
    const [fields, total] = await Promise.all([
      Field.find(query)
        .populate('farm', 'name location')
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(),
      Field.countDocuments(query),
    ]);

    // Calculate aggregated metrics for current filter view
    const totalCultivatedArea = fields.reduce((acc, f) => acc + (f.area || 0), 0);

    return res.status(200).json({
      success: true,
      message: 'Fields retrieved successfully.',
      data: fields,
      meta: {
        summary: {
          returnedCount: fields.length,
          totalMatchingAreaHectares: Number(totalCultivatedArea.toFixed(2)),
        },
        pagination: {
          totalRecords: total,
          currentPage: page,
          totalPages: Math.ceil(total / limit) || 1,
          limit,
          hasNextPage: page < Math.ceil(total / limit),
          hasPrevPage: page > 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get single field by ID
 * @route   GET /api/v1/fields/:id
 * @access  Private
 */
export const getFieldById = async (req, res, next) => {
  try {
    const field = await Field.findById(req.params.id)
      .populate('farm', 'name location totalArea')
      .populate('owner', 'name email');

    if (!field) {
      return errorResponse(res, 404, 'Field not found.');
    }

    // Check authorization: User must own the field or be admin (read-only oversight)
    if (
      req.user.role !== 'admin' &&
      field.owner._id.toString() !== req.user._id.toString()
    ) {
      return errorResponse(res, 403, 'Forbidden: You do not have permission to view this field.');
    }

    return successResponse(res, 200, 'Field details retrieved successfully.', { field });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Update an existing field
 * @route   PUT /api/v1/fields/:id
 * @access  Private (Owner or Admin)
 */
export const updateField = async (req, res, next) => {
  try {
    const field = await Field.findById(req.params.id);

    if (!field) {
      return errorResponse(res, 404, 'Field not found.');
    }

    // Ownership check
    if (field.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You do not have permission to modify this field.');
    }

    const { name, area, mainCrop, soilType, status, irrigationType, boundaries, notes } = req.body;

    if (name) {
      // Check if updating name collides with another field in the same farm
      const duplicate = await Field.findOne({
        _id: { $ne: field._id },
        farm: field.farm,
        name: name.trim(),
      });

      if (duplicate) {
        return errorResponse(res, 409, `A field named '${name.trim()}' already exists in this farm.`);
      }
      field.name = name.trim();
    }

    if (area !== undefined) field.area = Number(area);
    if (mainCrop) field.mainCrop = mainCrop.trim();
    if (soilType) field.soilType = soilType;
    if (status) field.status = status;
    if (irrigationType) field.irrigationType = irrigationType;
    if (boundaries) field.boundaries = boundaries;
    if (notes !== undefined) field.notes = notes;

    const updatedField = await field.save();

    return successResponse(res, 200, 'Field updated successfully.', { field: updatedField });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Delete a field
 * @route   DELETE /api/v1/fields/:id
 * @access  Private (Owner or Admin)
 */
export const deleteField = async (req, res, next) => {
  try {
    const field = await Field.findById(req.params.id);

    if (!field) {
      return errorResponse(res, 404, 'Field not found.');
    }

    // Ownership check
    if (field.owner.toString() !== req.user._id.toString()) {
      return errorResponse(res, 403, 'Forbidden: You do not have permission to delete this field.');
    }

    await Activity.deleteMany({ fieldId: field._id });
    await field.deleteOne();

    return successResponse(res, 200, `Field '${field.name}' deleted successfully.`);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Get all fields belonging to a specific farm
 * @route   GET /api/v1/fields/farm/:farmId
 * @access  Private
 */
export const getFieldsByFarm = async (req, res, next) => {
  try {
    const { farmId } = req.params;

    const farm = await Farm.findById(farmId);
    if (!farm) {
      return errorResponse(res, 404, 'Farm not found.');
    }

    if (
      req.user.role !== 'admin' &&
      farm.owner.toString() !== req.user._id.toString()
    ) {
      return errorResponse(res, 403, 'Forbidden: You do not have permission to view fields of this farm.');
    }

    // Fast indexed query
    const fields = await Field.find({ farm: farmId }).sort({ createdAt: -1 }).lean();

    const totalArea = fields.reduce((sum, f) => sum + (f.area || 0), 0);

    return successResponse(res, 200, `Fields for farm '${farm.name}' retrieved.`, {
      farmId,
      farmName: farm.name,
      fieldCount: fields.length,
      totalAreaHectares: Number(totalArea.toFixed(2)),
      fields,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Export fields as CSV (FR-09, AC-06)
 * @route   GET /api/v1/fields/export/csv
 * @access  Private (Farmer / Admin)
 */
export const exportFieldsCSV = async (req, res, next) => {
  try {
    const query = req.user.role === 'admin' ? {} : { owner: req.user._id };

    const fields = await Field.find(query)
      .populate('farm', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const headers = [
      'Field_ID',
      'Farm_Name',
      'Field_Name',
      'Area_Ha',
      'Main_Crop',
      'Soil_Type',
      'Status',
      'Irrigation_Type',
      'Created_At',
    ];

    const rows = fields.map((field) => [
      field._id,
      field.farm ? field.farm.name : 'N/A',
      field.name,
      field.area,
      field.mainCrop,
      field.soilType,
      field.status,
      field.irrigationType,
      field.createdAt ? new Date(field.createdAt).toISOString() : '',
    ]);

    const csvContent = buildCsv(headers, rows);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="agrove_fields_export.csv"');
    res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
};

