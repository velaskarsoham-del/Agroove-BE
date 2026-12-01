import express from 'express';
import {
  createField,
  getFields,
  getFieldById,
  updateField,
  deleteField,
  getFieldsByFarm,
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
  .post(authorize('farmer', 'admin'), validateCreateField, createField)
  .get(validateQueryFields, getFields);

router.get('/farm/:farmId', getFieldsByFarm);

router
  .route('/:id')
  .get(validateFieldId, getFieldById)
  .put(authorize('farmer', 'admin'), validateUpdateField, updateField)
  .delete(authorize('farmer', 'admin'), validateFieldId, deleteField);

export default router;
