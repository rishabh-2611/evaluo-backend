import { Router } from 'express';
import { Role } from '@prisma/client';
import * as questionController from '../controllers/question.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/rbac.middleware';
import { requireOrganizationContext } from '../middleware/org.middleware';
import { createQueryBuilder } from '../middleware/queryBuilder';
import { validate } from '../middleware/validate.middleware';
import { questionSchema, updateQuestionSchema } from '../schemas/exam.schema';
import { questionsQueryValidation } from '../validations/query/question.query.validation';

const router = Router();

router.use(authenticate);
router.use(requireOrganizationContext);
router.use(authorize(Role.EXAMINER, Role.ADMIN));

router.get(
	'/',
	createQueryBuilder(questionsQueryValidation),
	questionController.listQuestions
);
router.post('/', validate(questionSchema), questionController.createQuestion);
router.put('/:id', validate(updateQuestionSchema), questionController.updateQuestion);
router.delete('/:id', questionController.deleteQuestion);

export default router;
