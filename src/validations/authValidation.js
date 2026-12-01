import { body } from 'express-validator';
import { validate } from './validate.js';

export const validateSignup = validate([
  body('name')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-zA-Z])(?=.*\d)/).withMessage('Password must contain at least one letter and one number'),
  body('role')
    .optional()
    .isIn(['farmer', 'advisor', 'admin']).withMessage('Role must be farmer, advisor, or admin'),
  body('phone')
    .optional()
    .trim(),
]);

export const validateLogin = validate([
  body('email')
    .trim()
    .notEmpty().withMessage('Email address is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required'),
]);

export const validateProfileUpdate = validate([
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be between 2 and 100 characters'),
  body('phone')
    .optional()
    .trim(),
  body('preferences')
    .optional()
    .isObject().withMessage('Preferences must be an object'),
  body('preferences.language')
    .optional()
    .isString(),
  body('preferences.unitSystem')
    .optional()
    .isIn(['metric', 'imperial']).withMessage('Unit system must be metric or imperial'),
]);

export const validatePasswordChange = validate([
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 8 }).withMessage('New password must be at least 8 characters long')
    .matches(/^(?=.*[a-zA-Z])(?=.*\d)/).withMessage('New password must contain at least one letter and one number'),
]);

