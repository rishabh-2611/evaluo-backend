import { z } from 'zod';
import { Role } from '@prisma/client';

export const createInviteSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    role: z.nativeEnum(Role).refine(
      (r) => r === Role.EXAMINER || r === Role.STUDENT,
      { message: 'Role must be EXAMINER or STUDENT' },
    ),
  }),
});

export type CreateInviteInput = z.infer<typeof createInviteSchema>['body'];

/** Used by SUPER_ADMIN routes — allows ADMIN, EXAMINER, or STUDENT */
export const createSuperAdminInviteSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    role: z.nativeEnum(Role).refine(
      (r) => r === Role.ADMIN || r === Role.EXAMINER || r === Role.STUDENT,
      { message: 'Role must be ADMIN, EXAMINER, or STUDENT' },
    ),
  }),
  params: z.object({
    id: z.string().uuid('Invalid organization ID'),
  }),
});

export type CreateSuperAdminInviteInput = z.infer<typeof createSuperAdminInviteSchema>['body'];

export const revokeOrgInviteParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid organization ID'),
    inviteId: z.string().uuid('Invalid invite ID'),
  }),
});
