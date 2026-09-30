const express = require('express');
const router = express.Router();
const {
  getAdvisories,
  getContextualAdvisory,
  getAdvisoryById,
  createAdvisory,
  updateAdvisory,
  deleteAdvisory,
  getAdvisoryMetrics
} = require('../controllers/advisoryController');
const { protect, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  createAdvisoryValidation,
  updateAdvisoryValidation,
  advisoryQueryValidation
} = require('../validations/advisoryValidation');

// ==========================================
// FARMER & PUBLIC ADVISORY DISCOVERY (FR-04)
// ==========================================

// Browse and filter advisory guides
router.get('/', advisoryQueryValidation, validate, getAdvisories);

// Tailored recommendations by field's crop and soil type (AC-04)
router.get('/contextual/:fieldId', protect, getContextualAdvisory);

// Read single advisory article
router.get('/:id', getAdvisoryById);

// ==========================================
// ADMIN PANEL ADVISORY MANAGEMENT (FR-05)
// ==========================================

// Metric dashboard for advisory articles
router.get('/admin/metrics', protect, authorize('admin'), getAdvisoryMetrics);

// Create advisory guidance
router.post(
  '/admin',
  protect,
  authorize('admin'),
  createAdvisoryValidation,
  validate,
  createAdvisory
);

// Update advisory guidance
router.put(
  '/admin/:id',
  protect,
  authorize('admin'),
  updateAdvisoryValidation,
  validate,
  updateAdvisory
);

// Delete advisory guidance
router.delete(
  '/admin/:id',
  protect,
  authorize('admin'),
  deleteAdvisory
);

module.exports = router;
