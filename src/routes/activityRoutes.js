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
import { authorize } from '../middleware/roleMiddleware.js';
import { verifyFieldOwnership } from '../middleware/fieldOwnership.js';
import {
  validateCreateActivity,
  validateUpdateActivity,
  validateActivityFilter,
  validateActivityId,
  validateYieldSummaryQuery,
} from '../validations/activityValidation.js';

const router = express.Router({ mergeParams: true });

// All activity routes require authentication
router.use(protect);

// Global activity endpoints
router.get('/timeline', authorize('farmer', 'admin'), validateActivityFilter, getActivityTimeline);
router.get('/yield-summary', authorize('farmer', 'admin'), validateYieldSummaryQuery, getYieldSummary);
router.get('/export/csv', authorize('farmer', 'admin'), exportActivitiesCSV);

// Mounted both at /api/v1/activities and /api/v1/fields/:fieldId/activities
router
  .route('/')
  .post(authorize('farmer'), verifyFieldOwnership, validateCreateActivity, createActivity)
  .get(authorize('farmer', 'admin'), validateActivityFilter, (req, res, next) => {
    if (req.params.fieldId) {
      return verifyFieldOwnership(req, res, () => getFieldActivities(req, res, next));
    }
    return getActivities(req, res, next);
  });

// Single activity operations by ID
router
  .route('/:id')
  .get(authorize('farmer', 'admin'), validateActivityId, getActivityById)
  .put(authorize('farmer'), validateUpdateActivity, updateActivity)
  .patch(authorize('farmer'), validateUpdateActivity, updateActivity)
  .delete(authorize('farmer'), validateActivityId, deleteActivity);

export default router;
