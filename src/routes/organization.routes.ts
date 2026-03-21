import { Router } from 'express';
import { Role } from '@prisma/client';
import * as organizationController from '../controllers/organization.controller';
import { authenticate } from '../middleware/auth.middleware';
import { authorize } from '../middleware/rbac.middleware';
import { createQueryBuilder } from '../middleware/queryBuilder';
import { validate } from '../middleware/validate.middleware';
import { organizationsQueryValidation } from '../validations/query/organization.query.validation';
import {
  organizationUsersQueryValidation,
  superAdminUsersQueryValidation,
} from '../validations/query/user.query.validation';
import { organizationInvitesQueryValidation } from '../validations/query/invite.query.validation';
import {
  createOrganizationSchema,
  updateOrganizationSchema,
  organizationParamsSchema,
} from '../schemas/organization.schema';
import {
  createSuperAdminInviteSchema,
  revokeOrgInviteParamsSchema,
} from '../schemas/invite.schema';

const router = Router();

router.use(authenticate);
router.use(authorize(Role.SUPER_ADMIN));

// Platform-level metrics (before /organizations to avoid swallowing the segment)
router.get('/metrics', organizationController.getPlatformMetrics);

// Organization CRUD
router.get(
  '/organizations',
  createQueryBuilder(organizationsQueryValidation),
  organizationController.listOrganizations
);
router.post('/organizations', validate(createOrganizationSchema), organizationController.createOrganization);
router.get('/organizations/:id', validate(organizationParamsSchema), organizationController.getOrganization);
router.patch('/organizations/:id', validate(updateOrganizationSchema), organizationController.updateOrganization);
router.delete('/organizations/:id', validate(organizationParamsSchema), organizationController.deleteOrganization);

// Cross-org user management
router.get(
  '/organizations/:id/users',
  validate(organizationParamsSchema),
  createQueryBuilder(organizationUsersQueryValidation),
  organizationController.listOrganizationUsers
);
router.get(
  '/users',
  createQueryBuilder(superAdminUsersQueryValidation),
  organizationController.listAllUsers
);

// Org-scoped invite management
router.get(
  '/organizations/:id/invites',
  validate(organizationParamsSchema),
  createQueryBuilder(organizationInvitesQueryValidation),
  organizationController.listOrgInvites
);
router.post('/organizations/:id/invites', validate(createSuperAdminInviteSchema), organizationController.createOrgInvite);
router.delete('/organizations/:id/invites/:inviteId', validate(revokeOrgInviteParamsSchema), organizationController.revokeOrgInvite);

export default router;
