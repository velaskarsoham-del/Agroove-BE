import express from 'express';
import {
  getAdvisories,
  getContextualAdvisory,
  getAdvisoryById,
  getAdminAdvisories,
  getAdminAdvisoryById,
  createAdvisory,
  updateAdvisory,
  togglePublishAdvisory,
  deleteAdvisory,
  getAdvisoryMetrics,
  getAdvisoryOptions,
} from '../controllers/advisoryController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import {
  validateCreateAdvisory,
  validateUpdateAdvisory,
  validateAdvisoryQuery,
  validateAdminAdvisoryQuery,
  validateAdvisoryId,
  validatePublishAdvisory,
} from '../validations/advisoryValidation.js';

const router = express.Router();

// All advisory endpoints require authentication per Section 4.3
router.use(protect);

// Admin / Advisor advisory management (placed before /:id to avoid route shadowing)
router.get('/admin/metrics', authorize('admin', 'advisor'), getAdvisoryMetrics);
router.get('/admin/options', authorize('admin', 'advisor'), getAdvisoryOptions);
router.get('/admin', authorize('admin', 'advisor'), validateAdminAdvisoryQuery, getAdminAdvisories);
router.get('/admin/:id', authorize('admin', 'advisor'), validateAdvisoryId, getAdminAdvisoryById);
router.post('/admin', authorize('admin', 'advisor'), validateCreateAdvisory, createAdvisory);
router.put('/admin/:id', authorize('admin', 'advisor'), validateUpdateAdvisory, updateAdvisory);
router.patch('/admin/:id/publish', authorize('admin'), validatePublishAdvisory, togglePublishAdvisory);
router.delete('/admin/:id', authorize('admin'), validateAdvisoryId, deleteAdvisory);

// Advisory Hub & contextual discovery (FR-04)
router.get('/', validateAdvisoryQuery, getAdvisories);
router.get('/contextual/:fieldId', authorize('farmer', 'admin'), getContextualAdvisory);
router.get('/:id', validateAdvisoryId, getAdvisoryById);

export default router;
