const express = require('express');
const router = express.Router();
const {
  createField,
  getFields,
  getFieldById,
  updateField,
  deleteField
} = require('../controllers/fieldController');
const { protect } = require('../middleware/auth');
const activityRouter = require('./activityRoutes');

// Re-route into other resource routers: /api/fields/:fieldId/activities
router.use('/:fieldId/activities', activityRouter);

// All field routes require authentication
router.use(protect);

router
  .route('/')
  .post(createField)
  .get(getFields);

router
  .route('/:id')
  .get(getFieldById)
  .put(updateField)
  .delete(deleteField);

module.exports = router;
