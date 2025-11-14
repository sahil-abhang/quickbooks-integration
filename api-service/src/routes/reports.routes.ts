import { Router } from 'express';
import { syncReports, getReport, listReports } from '../controllers/reports.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

router.use(requireAuth);

router.post('/sync', syncReports);
router.get('/:type', getReport);
router.get('/', listReports);

export default router;

