import express from 'express';
import {
  createActivity,
  getActivities,
  getFieldActivities,
  getActivityById,
  updateActivity,
  deleteActivity,
  getActivityTimeline,
  getYieldSummary,
  exportActivitiesCSV,
} from '../controllers/activityController.js';
import { protect } from '../middleware/authMiddleware.js';
import { verifyFieldOwnership } from '../middleware/fieldOwnership.js';
import {
  validateCreateActivity,
  validateUpdateActivity,
  validateActivityFilter,
  validateActivityId,
} from '../validations/activityValidation.js';

const router = express.Router({ mergeParams: true });

// All activity routes require authentication
router.use(protect);

// Global activity endpoints
router.get('/timeline', validateActivityFilter, getActivityTimeline);
router.get('/yield-summary', getYieldSummary);
router.get('/export/csv', exportActivitiesCSV);

// Mounted both at /api/v1/activities and /api/v1/fields/:fieldId/activities
router
  .route('/')
  .post(verifyFieldOwnership, validateCreateActivity, createActivity)
  .get(validateActivityFilter, (req, res, next) => {
    if (req.params.fieldId) {
      return verifyFieldOwnership(req, res, () => getFieldActivities(req, res, next));
    }
    return getActivities(req, res, next);
  });

// Single activity operations by ID
router
  .route('/:id')
  .get(validateActivityId, getActivityById)
  .put(validateUpdateActivity, updateActivity)
  .delete(validateActivityId, deleteActivity);

export default router;
