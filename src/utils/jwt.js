import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Generate a signed JWT token
 * @param {Object} payload - Object containing userId, role, and email
 * @param {string|number} expiresIn - Expiration string (e.g., '7d', '24h')
 * @returns {string} - Signed JWT
 */
export const signToken = (payload, expiresIn = env.JWT_EXPIRES_IN) => {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn,
    issuer: 'agrove-api',
  });
};

/**
 * Verify and decode a JWT token
 * @param {string} token
 * @returns {Object} decoded payload
 */
export const verifyToken = (token) => {
  return jwt.verify(token, env.JWT_SECRET, {
    issuer: 'agrove-api',
  });
};

