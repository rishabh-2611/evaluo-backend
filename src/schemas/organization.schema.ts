import { z } from 'zod';

const orgDetailFields = {
  logo: z.string().max(1000).nullable().optional(),
  website: z.string().max(500).nullable().optional(),
  contactEmail: z.string().email('Invalid contact email').nullable().optional(),
  address: z.string().max(500).nullable().optional(),
  contactNumber: z.string().max(30).nullable().optional(),
};

export const createOrganizationSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Organization name is required').max(100, 'Name too long'),
    ...orgDetailFields,
  }),
});

export const updateOrganizationSchema = z.object({
  body: z
    .object({
      name: z.string().min(1, 'Organization name is required').max(100, 'Name too long').optional(),
      ...orgDetailFields,
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
      message: 'At least one field must be provided',
    }),
  params: z.object({
    id: z.string().uuid('Invalid organization ID'),
  }),
});

/** For PATCH /admin/organization — no params, org ID comes from JWT */
export const updateOwnOrganizationSchema = z.object({
  body: z
    .object({
      name: z.string().min(1, 'Organization name is required').max(100, 'Name too long').optional(),
      ...orgDetailFields,
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
      message: 'At least one field must be provided',
    }),
});

export const organizationParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid('Invalid organization ID'),
  }),
});

export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>['body'];
export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>['body'];
export type UpdateOwnOrganizationInput = z.infer<typeof updateOwnOrganizationSchema>['body'];
