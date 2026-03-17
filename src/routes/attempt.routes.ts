import { Router } from 'express';
import { Role } from '@prisma/client';
import * as attemptController from '../controllers/attempt.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/rbac.middleware';
import { requireOrganizationContext } from '../middleware/org.middleware';
import { validate } from '../middleware/validate.middleware';
import { saveAnswerSchema } from '../schemas/answer.schema';

const router = Router();

router.use(authenticate);
router.use(requireOrganizationContext);
router.use(authorize(Role.STUDENT));

router.post('/:id/answer', validate(saveAnswerSchema), attemptController.saveAnswer);
router.post('/:id/submit', attemptController.submitExam);
router.get('/:id/result', attemptController.getResult);

export default router;
