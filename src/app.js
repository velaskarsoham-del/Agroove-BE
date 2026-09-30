const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/authRoutes');
const fieldRoutes = require('./routes/fieldRoutes');
const activityRoutes = require('./routes/activityRoutes');
const advisoryRoutes = require('./routes/advisoryRoutes');

const app = express();

// Core middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

// HTTP Request Logger in development
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health Check API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    timestamp: new Date().toISOString(),
    service: 'Agrove Farm Management & Advisory API'
  });
});

// API Routes Mount
app.use('/api/auth', authRoutes);
app.use('/api/fields', fieldRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/advisories', advisoryRoutes);

// 404 Route Catch-All
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `API Route ${req.originalUrl} not found`
  });
});

// Centralized Error Handling Middleware
app.use(errorHandler);

module.exports = app;
