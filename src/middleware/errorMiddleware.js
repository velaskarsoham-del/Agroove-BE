import { env } from '../config/env.js';
import { errorResponse } from '../utils/apiResponse.js';

/**
 * 404 Route Not Found Middleware
 */
export const notFound = (req, res, _next) => {
  return errorResponse(res, 404, `Endpoint not found: [${req.method}] ${req.originalUrl}`);
};

/**
 * Global Centralized Error Handling Middleware (NFR-03 Security)
 */
export const errorHandler = (err, req, res, _next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || 'Internal Server Error';
  let errors = null;

  // Handle Mongoose Bad ObjectId (CastError)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid resource identifier format for field '${err.path}'`;
  }

  // Handle Mongoose Duplicate Key Error (Code 11000)
  if (err.code === 11000) {
    statusCode = 409;
    const duplicatedFields = Object.keys(err.keyValue || {});
    message = `Duplicate field value entered for [${duplicatedFields.join(', ')}]. It must be unique.`;
    errors = err.keyValue;
  }

  // Handle Mongoose Schema Validation Errors
  if (err.name === 'ValidationError') {
    statusCode = 422;
    message = 'Validation error occurred';
    errors = Object.values(err.errors).map((val) => ({
      field: val.path,
      message: val.message,
    }));
  }

  // Handle JSON Web Token Errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
  }

  // Log error stack trace in development
  if (env.NODE_ENV !== 'production') {
    console.error(`[Error] ${statusCode} - ${message}\n`, err.stack);
  } else {
    console.error(`[Error] ${statusCode} - ${message}`);
  }

  const responsePayload = {
    success: false,
    message,
  };

  if (errors) {
    responsePayload.errors = errors;
  }

  // Never leak internal stack trace in production (NFR-03)
  if (env.NODE_ENV !== 'production') {
    responsePayload.stack = err.stack;
  }

  return res.status(statusCode).json(responsePayload);
};

