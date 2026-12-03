import { Router } from 'express';

import {
  createPartyController,
  deletePartyController,
  getPartyDetailController,
  listPartiesController,
  updatePartyController,
} from '../controllers/partyController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import errorHandler from '../utils/ExpressError.js';

const router = Router();

router.use(requireAuth);

router.get('/', errorHandler(listPartiesController));
router.post('/', errorHandler(createPartyController));
router.get('/:id', errorHandler(getPartyDetailController));
router.patch('/:id', errorHandler(updatePartyController));
router.delete('/:id', errorHandler(deletePartyController));

export default router;
