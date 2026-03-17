import { Router } from 'express';
import * as authController from '../controllers/auth.controller';
import { validate } from '../middleware/validate.middleware';
import { authenticate } from '../middleware/auth.middleware';
import { registerSchema, registerSuperAdminSchema, loginSchema } from '../schemas/auth.schema';

const router = Router();

router.post('/register', validate(registerSchema), authController.register);
router.post('/register-super-admin', validate(registerSuperAdminSchema), authController.registerSuperAdmin);
router.post('/login', validate(loginSchema), authController.login);
router.get('/me', authenticate, authController.me);
router.get('/invite/:token', authController.getInviteByToken);

export default router;
