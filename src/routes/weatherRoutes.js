import express from 'express';
import { query } from 'express-validator';
import { getFarmWeather } from '../controllers/weatherController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { weatherLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../validations/validate.js';

const router = express.Router();

const validateWeatherQuery = validate([
  query('farmId')
    .notEmpty()
    .withMessage('farmId query parameter is required')
    .isMongoId()
    .withMessage('Invalid farmId format'),
]);

router.use(protect, authorize('farmer', 'admin'), weatherLimiter);

router.get('/', validateWeatherQuery, getFarmWeather);

export default router;
