import { Router } from 'express';

import {
  getMeController,
  loginController,
  registerController,
  updateMeController,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import errorHandler from '../utils/ExpressError.js';

const router = Router();

router.post('/register', errorHandler(registerController));
router.post('/login', errorHandler(loginController));
router.get('/me', requireAuth, errorHandler(getMeController));
router.patch('/me', requireAuth, errorHandler(updateMeController));

export default router;
