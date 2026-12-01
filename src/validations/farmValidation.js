import { body, param, query } from 'express-validator';
import { validate } from './validate.js';

export const validateCreateFarm = validate([
  body('name')
    .trim()
    .notEmpty().withMessage('Farm name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Farm name must be between 2 and 100 characters'),
  body('totalArea')
    .optional()
    .isFloat({ min: 0 }).withMessage('Total area must be a positive number'),
  body('climateZone')
    .optional()
    .trim(),
  body('location')
    .optional()
    .isObject().withMessage('Location must be an object'),
  body('location.coordinates.lat')
    .optional()
    .isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90'),
  body('location.coordinates.lng')
    .optional()
    .isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180'),
]);

export const validateUpdateFarm = validate([
  param('id')
    .isMongoId().withMessage('Invalid Farm ID format'),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Farm name must be between 2 and 100 characters'),
  body('totalArea')
    .optional()
    .isFloat({ min: 0 }).withMessage('Total area must be a positive number'),
]);

export const validateFarmId = validate([
  param('id')
    .isMongoId().withMessage('Invalid Farm ID format'),
]);

