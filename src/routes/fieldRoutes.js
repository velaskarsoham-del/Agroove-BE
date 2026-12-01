import express from 'express';
import {
  createField,
  getFields,
  getFieldById,
  updateField,
  deleteField,
  getFieldsByFarm,
  exportFieldsCSV,
} from '../controllers/fieldController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import {
  validateCreateField,
  validateUpdateField,
  validateFieldId,
  validateQueryFields,
} from '../validations/fieldValidation.js';
import activityRoutes from './activityRoutes.js';

const router = express.Router();

// All field routes require authentication
router.use(protect);

// Nested field activity routes (/api/v1/fields/:fieldId/activities)
router.use('/:fieldId/activities', activityRoutes);

router
  .route('/')
  .post(authorize('farmer'), validateCreateField, createField)
  .get(authorize('farmer', 'admin'), validateQueryFields, getFields);

router.get('/export/csv', authorize('farmer', 'admin'), exportFieldsCSV);

router.get('/farm/:farmId', authorize('farmer', 'admin'), getFieldsByFarm);

router
  .route('/:id')
  .get(authorize('farmer', 'admin'), validateFieldId, getFieldById)
  .put(authorize('farmer'), validateUpdateField, updateField)
  .patch(authorize('farmer'), validateUpdateField, updateField)
  .delete(authorize('farmer'), validateFieldId, deleteField);

export default router;
