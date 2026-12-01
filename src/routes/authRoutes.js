import express from 'express';
import {
  signup,
  login,
  getProfile,
  updateProfile,
  changePassword,
  logout,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import {
  validateSignup,
  validateLogin,
  validateProfileUpdate,
  validatePasswordChange,
} from '../validations/authValidation.js';

const router = express.Router();

// Public auth routes (with brute-force rate limiting)
router.post('/signup', authLimiter, validateSignup, signup);
router.post('/register', authLimiter, validateSignup, signup); // Alias for team convenience
router.post('/login', authLimiter, validateLogin, login);

// Protected routes (require valid JWT)
router.get('/me', protect, getProfile);
router.get('/profile', protect, getProfile); // Alias
router.put('/me', protect, validateProfileUpdate, updateProfile);
router.put('/change-password', protect, validatePasswordChange, changePassword);
router.post('/logout', protect, logout);

export default router;

