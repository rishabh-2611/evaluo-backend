import { Router } from 'express';
import multer from 'multer';
import { Role } from '@prisma/client';
import * as examController from '../controllers/exam.controller';
import * as attemptController from '../controllers/attempt.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/rbac.middleware';
import { requireOrganizationContext } from '../middleware/org.middleware';
import { createQueryBuilder } from '../middleware/queryBuilder';
import { validate } from '../middleware/validate.middleware';
import { examsQueryValidation } from '../validations/query/exam.query.validation';
import { createExamSchema, updateExamSchema } from '../schemas/exam.schema';
import { ApiError } from '../utils/apiError';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Only CSV files are allowed'));
    }
  },
});

router.use(authenticate);
router.use(requireOrganizationContext);

// Static routes MUST be registered before dynamic /:id routes
router.get('/available', authorize(Role.STUDENT), examController.getAvailableExams);

router.post('/', authorize(Role.EXAMINER, Role.ADMIN), validate(createExamSchema), examController.createExam);
router.get(
  '/',
  authorize(Role.EXAMINER, Role.ADMIN),
  createQueryBuilder(examsQueryValidation),
  examController.getExams
);

// Single exam with questions — accessible to all authenticated roles
router.get('/:id', examController.getExam);

router.patch('/:id', authorize(Role.EXAMINER, Role.ADMIN), validate(updateExamSchema), examController.updateExam);
router.delete('/:id', authorize(Role.EXAMINER, Role.ADMIN), examController.deleteExam);
router.patch('/:id/publish', authorize(Role.EXAMINER, Role.ADMIN), examController.publishExam);
router.post(
  '/:id/upload-csv',
  authorize(Role.EXAMINER, Role.ADMIN),
  upload.single('file'),
  examController.uploadCSV
);
router.post('/:id/start', authorize(Role.STUDENT), attemptController.startExam);
router.get('/:id/results', authorize(Role.EXAMINER), examController.getExamResults);

export default router;
