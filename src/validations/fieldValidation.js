import { body, param, query } from 'express-validator';
import { validate } from './validate.js';
import { VALID_SOIL_TYPES, VALID_FIELD_STATUSES, VALID_IRRIGATION_TYPES } from '../models/Field.js';

export const validateCreateField = validate([
  body('name')
    .trim()
    .notEmpty().withMessage('Field name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Field name must be between 2 and 100 characters'),
  body('farm')
    .notEmpty().withMessage('Farm ID is required')
    .isMongoId().withMessage('Invalid Farm ID format'),
  body('area')
    .notEmpty().withMessage('Area in hectares is required')
    .isFloat({ min: 0.01, max: 100000 }).withMessage('Area must be a number between 0.01 and 100,000 hectares'),
  body('mainCrop')
    .trim()
    .notEmpty().withMessage('Main crop is required')
    .isLength({ min: 2, max: 100 }).withMessage('Crop name must be between 2 and 100 characters'),
  body('soilType')
    .trim()
    .notEmpty().withMessage('Soil type is required')
    .isIn(VALID_SOIL_TYPES).withMessage(`Soil type must be one of: ${VALID_SOIL_TYPES.join(', ')}`),
  body('status')
    .optional()
    .isIn(VALID_FIELD_STATUSES).withMessage(`Status must be one of: ${VALID_FIELD_STATUSES.join(', ')}`),
  body('irrigationType')
    .optional()
    .isIn(VALID_IRRIGATION_TYPES).withMessage(`Irrigation type must be one of: ${VALID_IRRIGATION_TYPES.join(', ')}`),
  body('notes')
    .optional()
    .isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters'),
  body('boundaries')
    .optional()
    .isArray().withMessage('Boundaries must be an array of coordinate points'),
]);

export const validateUpdateField = validate([
  param('id')
    .isMongoId().withMessage('Invalid Field ID format'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Field name must be between 2 and 100 characters'),
  body('farm')
    .optional()
    .isMongoId().withMessage('Invalid Farm ID format'),
  body('area')
    .optional()
    .isFloat({ min: 0.01, max: 100000 }).withMessage('Area must be a number between 0.01 and 100,000 hectares'),
  body('mainCrop')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Crop name must be between 2 and 100 characters'),
  body('soilType')
    .optional()
    .trim()
    .isIn(VALID_SOIL_TYPES).withMessage(`Soil type must be one of: ${VALID_SOIL_TYPES.join(', ')}`),
  body('status')
    .optional()
    .isIn(VALID_FIELD_STATUSES).withMessage(`Status must be one of: ${VALID_FIELD_STATUSES.join(', ')}`),
  body('irrigationType')
    .optional()
    .isIn(VALID_IRRIGATION_TYPES).withMessage(`Irrigation type must be one of: ${VALID_IRRIGATION_TYPES.join(', ')}`),
  body('notes')
    .optional()
    .isLength({ max: 500 }).withMessage('Notes cannot exceed 500 characters'),
  body('boundaries')
    .optional()
    .isArray().withMessage('Boundaries must be an array of coordinate points'),
]);

export const validateFieldId = validate([
  param('id')
    .isMongoId().withMessage('Invalid Field ID format'),
]);

export const validateQueryFields = validate([
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('farm')
    .optional()
    .isMongoId().withMessage('Invalid farm filter ID'),
  query('soilType')
    .optional()
    .isIn(VALID_SOIL_TYPES).withMessage('Invalid soilType filter value'),
  query('status')
    .optional()
    .isIn(VALID_FIELD_STATUSES).withMessage('Invalid status filter value'),
]);

