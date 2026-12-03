import { Router } from 'express';

import {
  exportReportController,
  getReportSummaryController,
} from '../controllers/reportController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import errorHandler from '../utils/ExpressError.js';

const router = Router();

router.use(requireAuth);

router.get('/summary', errorHandler(getReportSummaryController));
router.get('/export', errorHandler(exportReportController));

export default router;
