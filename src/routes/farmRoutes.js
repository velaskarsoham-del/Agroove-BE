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
  .post(authorize('farmer', 'admin'), validateCreateFarm, createFarm)
  .get(getFarms);

router
  .route('/:id')
  .get(validateFarmId, getFarmById)
  .put(authorize('farmer', 'admin'), validateUpdateFarm, updateFarm)
  .delete(authorize('farmer', 'admin'), validateFarmId, deleteFarm);

export default router;

