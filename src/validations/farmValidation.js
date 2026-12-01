import { body, param } from 'express-validator';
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
  body('location')
    .optional()
    .isObject().withMessage('Location must be an object'),
  body('location.city')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 }).withMessage('City cannot exceed 100 characters'),
  body('location.state')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 }).withMessage('State cannot exceed 100 characters'),
  body('location.coordinates')
    .optional()
    .isObject().withMessage('Coordinates must be an object'),
  body('location.coordinates.lat')
    .optional({ nullable: true })
    .isFloat({ min: -90, max: 90 }).withMessage('Latitude must be between -90 and 90'),
  body('location.coordinates.lng')
    .optional({ nullable: true })
    .isFloat({ min: -180, max: 180 }).withMessage('Longitude must be between -180 and 180'),
]);

export const validateFarmId = validate([
  param('id')
    .isMongoId().withMessage('Invalid Farm ID format'),
]);

