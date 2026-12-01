import express from 'express';
import { listUsers, updateUserRole } from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorize } from '../middleware/roleMiddleware.js';
import { validateListUsers, validateUpdateUserRole } from '../validations/userValidation.js';

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/', validateListUsers, listUsers);
router.patch('/:id/role', validateUpdateUserRole, updateUserRole);

export default router;
