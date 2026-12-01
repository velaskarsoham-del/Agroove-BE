import { body, param, query } from 'express-validator';
import { validate } from './validate.js';
import { VALID_YIELD_UNITS } from '../utils/yield.js';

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

  body('details.yieldUnit')
    .optional()
    .isIn(VALID_YIELD_UNITS)
    .withMessage(`yieldUnit must be one of: ${VALID_YIELD_UNITS.join(', ')}`),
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

  body('details.yieldUnit')
    .optional()
    .isIn(VALID_YIELD_UNITS)
    .withMessage(`yieldUnit must be one of: ${VALID_YIELD_UNITS.join(', ')}`),
]);

export const validateActivityId = validate([
  param('id')
    .isMongoId()
    .withMessage('A valid Activity ID must be provided'),
]);

export const validateActivityFilter = validate([
  query('fieldId')
    .optional({ values: 'falsy' })
    .isMongoId()
    .withMessage('fieldId must be a valid MongoDB ID'),

  query('type')
    .optional({ values: 'falsy' })
    .custom((val) => {
      const tokens = String(val)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);
      if (tokens.length === 0) {
        throw new Error('type query filter cannot be empty');
      }
      const invalid = tokens.filter((t) => !validActivityTypes.includes(t));
      if (invalid.length > 0) {
        throw new Error(
          `type query filter must contain only: ${validActivityTypes.join(', ')}`
        );
      }
      return true;
    }),

  query('from')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('from must be a valid ISO 8601 date'),

  query('to')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('to must be a valid ISO 8601 date')
    .custom((toVal, { req }) => {
      if (req.query.from && new Date(req.query.from) > new Date(toVal)) {
        throw new Error('from date must be earlier than or equal to to date');
      }
      return true;
    }),

  query('startDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('startDate must be a valid ISO 8601 date'),

  query('endDate')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('endDate must be a valid ISO 8601 date'),

  query('order')
    .optional({ values: 'falsy' })
    .isIn(['asc', 'desc'])
    .withMessage('order must be asc or desc'),

  query('page')
    .optional({ values: 'falsy' })
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer'),

  query('limit')
    .optional({ values: 'falsy' })
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100'),
]);

export const validateYieldSummaryQuery = validate([
  query('from')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('from must be a valid ISO 8601 date'),
  query('to')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('to must be a valid ISO 8601 date')
    .custom((toVal, { req }) => {
      if (req.query.from && new Date(req.query.from) > new Date(toVal)) {
        throw new Error('from date must be earlier than or equal to to date');
      }
      return true;
    }),
  query('groupBy')
    .optional({ values: 'falsy' })
    .isIn(['crop', 'field'])
    .withMessage('groupBy must be crop or field'),
]);
