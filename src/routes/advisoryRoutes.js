import express from 'express';
import {
  getAdvisories,
  getContextualAdvisory,
  getAdvisoryById,
  createAdvisory,
  updateAdvisory,
  deleteAdvisory,
  getAdvisoryMetrics,
} from '../controllers/advisoryController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import {
  validateCreateAdvisory,
  validateUpdateAdvisory,
  validateAdvisoryQuery,
} from '../validations/advisoryValidation.js';

const router = express.Router();

// Admin / Advisor advisory management (placed before /:id to avoid route shadowing)
router.get('/admin/metrics', protect, authorize('admin', 'advisor'), getAdvisoryMetrics);
router.post('/admin', protect, authorize('admin', 'advisor'), validateCreateAdvisory, createAdvisory);
router.put('/admin/:id', protect, authorize('admin', 'advisor'), validateUpdateAdvisory, updateAdvisory);
router.delete('/admin/:id', protect, authorize('admin'), deleteAdvisory);

// Farmer & public advisory discovery (FR-04)
router.get('/', validateAdvisoryQuery, getAdvisories);
router.get('/contextual/:fieldId', protect, getContextualAdvisory);
router.get('/:id', getAdvisoryById);

export default router;
