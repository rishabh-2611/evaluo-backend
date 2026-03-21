import { Router } from 'express';
import authRoutes from './auth.routes';
import examRoutes from './exam.routes';
import attemptRoutes from './attempt.routes';
import adminRoutes from './admin.routes';
import questionRoutes from './question.routes';
import organizationRoutes from './organization.routes';
import aiRoutes from './ai.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/exams', examRoutes);
router.use('/attempts', attemptRoutes);
router.use('/admin', adminRoutes);
router.use('/questions', questionRoutes);
router.use('/ai', aiRoutes);
router.use('/super-admin', organizationRoutes);

export default router;
