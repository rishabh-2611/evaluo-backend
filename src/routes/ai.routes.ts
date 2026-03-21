import { Router } from 'express';
import { Role } from '@prisma/client';
import * as aiController from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/rbac.middleware';
import { requireOrganizationContext } from '../middleware/org.middleware';
import { validate } from '../middleware/validate.middleware';
import { generateQuestionsSchema } from '../schemas/ai.schema';

const router = Router();

router.use(authenticate);
router.use(requireOrganizationContext);
router.use(authorize(Role.EXAMINER, Role.ADMIN));

router.post('/generate-questions', validate(generateQuestionsSchema), aiController.generateQuestions);

export default router;