import { Router } from 'express';
import { getAdminStatus } from '../controllers/matchController.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/status', authenticate, requireRole('admin'), getAdminStatus);

export default router;
