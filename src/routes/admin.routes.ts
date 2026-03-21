import { Router } from 'express';
import { Role } from '@prisma/client';
import * as adminController from '../controllers/admin.controller';
import * as inviteController from '../controllers/invite.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/rbac.middleware';
import { requireOrganizationContext } from '../middleware/org.middleware';
import { createQueryBuilder } from '../middleware/queryBuilder';
import { validate } from '../middleware/validate.middleware';
import {
  adminUsersQueryValidation,
} from '../validations/query/user.query.validation';
import {
  adminInvitesQueryValidation,
} from '../validations/query/invite.query.validation';
import { updateUserSchema } from '../schemas/admin.schema';
import { createInviteSchema } from '../schemas/invite.schema';
import { updateOwnOrganizationSchema } from '../schemas/organization.schema';

const router = Router();

router.use(authenticate);
router.use(requireOrganizationContext);
router.use(authorize(Role.ADMIN));

router.get(
	'/users',
	createQueryBuilder(adminUsersQueryValidation),
	adminController.listUsers
);
router.patch('/users/:id', validate(updateUserSchema), adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

router.get(
	'/invites',
	createQueryBuilder(adminInvitesQueryValidation),
	inviteController.listInvites
);
router.post('/invites', validate(createInviteSchema), inviteController.createInvite);
router.delete('/invites/:id', inviteController.revokeInvite);

// Organization settings — admin can view and update their own org
router.get('/organization', adminController.getOrgSettings);
router.patch('/organization', validate(updateOwnOrganizationSchema), adminController.updateOrgSettings);

export default router;
