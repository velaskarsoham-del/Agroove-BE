import { body, param, query } from 'express-validator';
import { validate } from './validate.js';

export const validateListUsers = validate([
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be between 1 and 100'),
  query('role')
    .optional()
    .isIn(['farmer', 'advisor', 'admin'])
    .withMessage('role filter must be farmer, advisor, or admin'),
  query('q')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search query cannot exceed 100 characters'),
]);

export const validateUpdateUserRole = validate([
  param('id')
    .isMongoId()
    .withMessage('Invalid user ID format'),
  body('role')
    .notEmpty()
    .withMessage('role is required')
    .isIn(['farmer', 'advisor'])
    .withMessage('role must be either farmer or advisor'),
]);
