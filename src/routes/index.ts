import { Router } from 'express';
import authRoutes from './auth.routes';
import examRoutes from './exam.routes';
import attemptRoutes from './attempt.routes';
import adminRoutes from './admin.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/exams', examRoutes);
router.use('/attempts', attemptRoutes);
router.use('/admin', adminRoutes);

export default router;
