import { body, param, query } from 'express-validator';
import { validate } from './validate.js';

const validActivityTypes = ['sowing', 'irrigation', 'pesticide', 'fertiliser', 'harvest'];

export const validateCreateActivity = validate([
  param('fieldId')
    .optional()
    .isMongoId()
    .withMessage('A valid MongoDB fieldId must be provided in URL parameters'),

  body('fieldId')
    .optional()
    .isMongoId()
    .withMessage('A valid MongoDB fieldId must be provided'),

  body('activityType')
    .trim()
    .notEmpty()
    .withMessage('activityType is required')
    .isIn(validActivityTypes)
    .withMessage(`activityType must be one of: ${validActivityTypes.join(', ')}`),

  body('date')
    .optional()
    .isISO8601()
    .toDate()
    .withMessage('date must be a valid ISO 8601 date'),

  body('notes')
    .optional()
    .isString()
    .isLength({ max: 1000 })
    .withMessage('notes cannot exceed 1000 characters'),

  body('details.seedQuantityKg')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('seedQuantityKg must be a non-negative number'),

  body('details.waterVolumeLiters')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('waterVolumeLiters must be a non-negative number'),

  body('details.pesticideDosage')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('pesticideDosage must be a non-negative number'),

  body('details.fertiliserQuantity')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('fertiliserQuantity must be a non-negative number'),

  body('details.yieldQuantity')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('yieldQuantity must be a non-negative number'),
]);

export const validateUpdateActivity = validate([
  param('id')
    .isMongoId()
    .withMessage('A valid Activity ID must be provided'),

  body('activityType')
    .optional()
    .trim()
    .isIn(validActivityTypes)
    .withMessage(`activityType must be one of: ${validActivityTypes.join(', ')}`),

  body('date')
    .optional()
    .isISO8601()
    .toDate()
    .withMessage('date must be a valid ISO 8601 date'),

  body('notes')
    .optional()
    .isString()
    .isLength({ max: 1000 })
    .withMessage('notes cannot exceed 1000 characters'),

  body('details.yieldQuantity')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('yieldQuantity must be a non-negative number'),
]);

export const validateActivityId = validate([
  param('id')
    .isMongoId()
    .withMessage('A valid Activity ID must be provided'),
]);

export const validateActivityFilter = validate([
  query('type')
    .optional()
    .isIn(validActivityTypes)
    .withMessage(`type query filter must be one of: ${validActivityTypes.join(', ')}`),

  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('startDate must be a valid ISO 8601 date'),

  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('endDate must be a valid ISO 8601 date'),
]);
