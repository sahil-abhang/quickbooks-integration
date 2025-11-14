import { Router } from 'express';
import { connect, callback, exchangeCode } from '../controllers/auth.controller';

const router = Router();

router.get('/connect', connect);
router.get('/callback', callback);
router.post('/exchange', exchangeCode);

export default router;

