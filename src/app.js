import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';

import { env } from './config/env.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import farmRoutes from './routes/farmRoutes.js';
import fieldRoutes from './routes/fieldRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import advisoryRoutes from './routes/advisoryRoutes.js';
import weatherRoutes from './routes/weatherRoutes.js';

const app = express();

// Security Headers (NFR-03 Security)
app.use(helmet());

// CORS Configuration
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || env.NODE_ENV !== 'production' || env.CLIENT_ORIGIN.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Cross-Origin Request Blocked by CORS policy'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
};
app.use(cors(corsOptions));

// HTTP Request Logger
if (env.NODE_ENV !== 'test') {
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Body parsers with size limit (protecting against payload flooding)
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Apply general rate limiting
app.use(generalLimiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    service: 'Agrove Backend API',
    role: 'Role 1 - Auth & Core Data',
  });
});

app.get(`${env.API_PREFIX}/health`, (req, res) => {
  res.status(200).json({
    status: 'healthy',
    version: 'v1',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use(`${env.API_PREFIX}/auth`, authRoutes);
app.use(`${env.API_PREFIX}/users`, userRoutes);
app.use(`${env.API_PREFIX}/farms`, farmRoutes);
app.use(`${env.API_PREFIX}/fields`, fieldRoutes);
app.use(`${env.API_PREFIX}/activities`, activityRoutes);
app.use(`${env.API_PREFIX}/advisories`, advisoryRoutes);
app.use(`${env.API_PREFIX}/advisory`, advisoryRoutes);
app.use(`${env.API_PREFIX}/weather`, weatherRoutes);

// Root route
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to Agrove Digital Farm Management Portal API',
    docs: `${env.API_PREFIX}/docs`,
    endpoints: {
      auth: `${env.API_PREFIX}/auth`,
      users: `${env.API_PREFIX}/users`,
      farms: `${env.API_PREFIX}/farms`,
      fields: `${env.API_PREFIX}/fields`,
      activities: `${env.API_PREFIX}/activities`,
      advisories: `${env.API_PREFIX}/advisories`,
      weather: `${env.API_PREFIX}/weather`,
    },
  });
});

// 404 Handler
app.use(notFound);

// Centralized Error Handler (NFR-03)
app.use(errorHandler);

export default app;
