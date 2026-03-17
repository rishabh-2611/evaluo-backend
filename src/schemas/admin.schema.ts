import { Role } from '@prisma/client';
import { z } from 'zod';

export const updateUserSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name cannot be empty').optional(),
    // SUPER_ADMIN cannot be assigned via the admin panel
    role: z
      .nativeEnum(Role, { errorMap: () => ({ message: 'Invalid role' }) })
      .refine((r) => r !== Role.SUPER_ADMIN, {
        message: 'SUPER_ADMIN role cannot be assigned through this endpoint',
      })
      .optional(),
  }).refine((data) => data.name !== undefined || data.role !== undefined, {
    message: 'At least one of name or role must be provided',
  }),
  params: z.object({
    id: z.string().uuid('Invalid user ID'),
  }),
});

export type UpdateUserInput = z.infer<typeof updateUserSchema>['body'];
