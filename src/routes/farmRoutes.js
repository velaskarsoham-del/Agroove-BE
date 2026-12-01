import express from 'express';
import {
  createFarm,
  getFarms,
  getFarmById,
  updateFarm,
  deleteFarm,
} from '../controllers/farmController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import {
  validateCreateFarm,
  validateUpdateFarm,
  validateFarmId,
} from '../validations/farmValidation.js';

const router = express.Router();

// All farm routes require authentication
router.use(protect);

router
  .route('/')
  .post(authorize('farmer'), validateCreateFarm, createFarm)
  .get(authorize('farmer', 'admin'), getFarms);

router
  .route('/:id')
  .get(authorize('farmer', 'admin'), validateFarmId, getFarmById)
  .put(authorize('farmer'), validateUpdateFarm, updateFarm)
  .patch(authorize('farmer'), validateUpdateFarm, updateFarm)
  .delete(authorize('farmer'), validateFarmId, deleteFarm);

export default router;

