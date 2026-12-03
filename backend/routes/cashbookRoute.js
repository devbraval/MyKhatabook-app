import { Router } from 'express';

import {
  createCashbookController,
  deleteCashbookController,
  listCashbookController,
  updateCashbookController,
} from '../controllers/cashbookController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import errorHandler from '../utils/ExpressError.js';

const router = Router();

router.use(requireAuth);

router.get('/', errorHandler(listCashbookController));
router.post('/', errorHandler(createCashbookController));
router.patch('/:id', errorHandler(updateCashbookController));
router.delete('/:id', errorHandler(deleteCashbookController));

export default router;
