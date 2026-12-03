import { Router } from 'express';

import {
  createTransactionController,
  deleteTransactionController,
  listTransactionsController,
  updateTransactionController,
} from '../controllers/transactionController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import errorHandler from '../utils/ExpressError.js';

const router = Router();

router.use(requireAuth);

router.get('/', errorHandler(listTransactionsController));
router.post('/', errorHandler(createTransactionController));
router.patch('/:id', errorHandler(updateTransactionController));
router.delete('/:id', errorHandler(deleteTransactionController));

export default router;
