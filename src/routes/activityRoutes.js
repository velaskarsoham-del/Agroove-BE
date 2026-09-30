const express = require('express');
const router = express.Router({ mergeParams: true });
const {
  createActivity,
  getFieldActivities,
  getActivityById,
  updateActivity,
  deleteActivity,
  getActivityTimeline,
  getYieldSummary,
  exportActivitiesCSV
} = require('../controllers/activityController');
const { protect } = require('../middleware/auth');
const { verifyFieldOwnership } = require('../middleware/fieldOwnership');
const { validate } = require('../middleware/validate');
const {
  createActivityValidation,
  updateActivityValidation,
  activityFilterValidation
} = require('../validations/activityValidation');

// All activity routes require authentication
router.use(protect);

// Global activity endpoints
router.get('/timeline', getActivityTimeline);
router.get('/yield-summary', getYieldSummary);
router.get('/export/csv', exportActivitiesCSV);

// Routes scoped to a specific field (mounted via /api/fields/:fieldId/activities)
router
  .route('/')
  .post(verifyFieldOwnership, createActivityValidation, validate, createActivity)
  .get(verifyFieldOwnership, activityFilterValidation, validate, getFieldActivities);

// Single activity operations by ID
router
  .route('/:id')
  .get(getActivityById)
  .put(updateActivityValidation, validate, updateActivity)
  .delete(deleteActivity);

module.exports = router;
