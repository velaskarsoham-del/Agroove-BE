import { body, param, query } from 'express-validator';
import { validate } from './validate.js';

const validCategories = ['crop_care', 'pest_indicator', 'fertiliser_tips', 'general'];
const validSeverityLevels = ['info', 'advisory', 'warning', 'critical'];

export const validateCreateAdvisory = validate([
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),

  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required')
    .isIn(validCategories)
    .withMessage(`Category must be one of: ${validCategories.join(', ')}`),

  body('summary')
    .trim()
    .notEmpty()
    .withMessage('Summary is required')
    .isLength({ max: 350 })
    .withMessage('Summary cannot exceed 350 characters'),

  body('content')
    .notEmpty()
    .withMessage('Content is required'),

  body('cropTypes')
    .optional()
    .isArray()
    .withMessage('cropTypes must be an array of crop names'),

  body('soilTypes')
    .optional()
    .isArray()
    .withMessage('soilTypes must be an array of soil types'),

  body('images')
    .optional()
    .isArray()
    .withMessage('images must be an array of image objects'),

  body('images.*.url')
    .optional()
    .isURL()
    .withMessage('Each image must specify a valid url'),

  body('severityLevel')
    .optional()
    .isIn(validSeverityLevels)
    .withMessage(`severityLevel must be one of: ${validSeverityLevels.join(', ')}`),
]);

export const validateUpdateAdvisory = validate([
  param('id')
    .isMongoId()
    .withMessage('A valid Advisory ID must be provided'),

  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty')
    .isLength({ max: 200 }),

  body('category')
    .optional()
    .trim()
    .isIn(validCategories)
    .withMessage(`Category must be one of: ${validCategories.join(', ')}`),

  body('severityLevel')
    .optional()
    .isIn(validSeverityLevels)
    .withMessage(`severityLevel must be one of: ${validSeverityLevels.join(', ')}`),
]);

export const validateAdvisoryQuery = validate([
  query('category')
    .optional()
    .isIn(validCategories)
    .withMessage(`category filter must be one of: ${validCategories.join(', ')}`),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be an integer between 1 and 100'),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be an integer >= 1'),
]);
