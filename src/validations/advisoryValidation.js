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

  body('tags')
    .optional()
    .isArray()
    .withMessage('tags must be an array of strings'),

  body('images')
    .optional()
    .isArray({ max: 4 })
    .withMessage('images must be an array of at most 4 image objects'),

  body('images.*.url')
    .notEmpty()
    .withMessage('Each image must specify a URL')
    .isURL({ protocols: ['https'], require_protocol: true })
    .withMessage('Each image URL must be a valid https:// URL'),

  body('images.*.caption')
    .optional()
    .isString()
    .isLength({ max: 200 })
    .withMessage('Image caption cannot exceed 200 characters'),

  body('images.*.altText')
    .optional()
    .isString()
    .isLength({ max: 200 })
    .withMessage('Image alt text cannot exceed 200 characters'),

  body('severityLevel')
    .optional()
    .isIn(validSeverityLevels)
    .withMessage(`severityLevel must be one of: ${validSeverityLevels.join(', ')}`),

  body('isPublished')
    .optional()
    .isBoolean()
    .withMessage('isPublished must be a boolean'),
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
    .isLength({ max: 200 })
    .withMessage('Title cannot exceed 200 characters'),

  body('category')
    .optional()
    .trim()
    .isIn(validCategories)
    .withMessage(`Category must be one of: ${validCategories.join(', ')}`),

  body('summary')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Summary cannot be empty')
    .isLength({ max: 350 })
    .withMessage('Summary cannot exceed 350 characters'),

  body('content')
    .optional()
    .notEmpty()
    .withMessage('Content cannot be empty'),

  body('cropTypes')
    .optional()
    .isArray()
    .withMessage('cropTypes must be an array of crop names'),

  body('soilTypes')
    .optional()
    .isArray()
    .withMessage('soilTypes must be an array of soil types'),

  body('tags')
    .optional()
    .isArray()
    .withMessage('tags must be an array of strings'),

  body('images')
    .optional()
    .isArray({ max: 4 })
    .withMessage('images must be an array of at most 4 image objects'),

  body('images.*.url')
    .notEmpty()
    .withMessage('Each image must specify a URL')
    .isURL({ protocols: ['https'], require_protocol: true })
    .withMessage('Each image URL must be a valid https:// URL'),

  body('images.*.caption')
    .optional()
    .isString()
    .isLength({ max: 200 })
    .withMessage('Image caption cannot exceed 200 characters'),

  body('images.*.altText')
    .optional()
    .isString()
    .isLength({ max: 200 })
    .withMessage('Image alt text cannot exceed 200 characters'),

  body('severityLevel')
    .optional()
    .isIn(validSeverityLevels)
    .withMessage(`severityLevel must be one of: ${validSeverityLevels.join(', ')}`),

  body('isPublished')
    .optional()
    .isBoolean()
    .withMessage('isPublished must be a boolean'),
]);

export const validateAdvisoryId = validate([
  param('id')
    .isMongoId()
    .withMessage('A valid Advisory ID must be provided'),
]);

export const validatePublishAdvisory = validate([
  param('id')
    .isMongoId()
    .withMessage('A valid Advisory ID must be provided'),
  body('isPublished')
    .exists({ checkNull: true })
    .withMessage('isPublished is required')
    .isBoolean()
    .withMessage('isPublished must be a boolean'),
]);

export const validateAdvisoryQuery = validate([
  query('category')
    .optional({ values: 'falsy' })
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

export const validateAdminAdvisoryQuery = validate([
  query('category')
    .optional({ values: 'falsy' })
    .isIn(validCategories)
    .withMessage(`category filter must be one of: ${validCategories.join(', ')}`),

  query('published')
    .optional({ values: 'falsy' })
    .isIn(['true', 'false'])
    .withMessage('published filter must be true or false'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be an integer between 1 and 100'),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be an integer >= 1'),
]);
