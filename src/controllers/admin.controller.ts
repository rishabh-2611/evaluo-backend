import { Response } from 'express';
import { Role } from '@prisma/client';
import { asyncHandler } from '../utils/asyncHandler';
import * as adminService from '../services/admin.service';
import { AuthenticatedRequest } from '../types';
import { ApiError } from '../utils/apiError';

function requireOrganizationId(req: AuthenticatedRequest): string {
  const { organizationId, role } = req.user!;
  if (!organizationId) {
    if (role === Role.SUPER_ADMIN) {
      throw new ApiError(400, 'Use /super-admin routes to manage all organizations');
    }
    throw new ApiError(400, 'Organization context is required');
  }
  return organizationId;
}

export const listUsers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const organizationId = requireOrganizationId(req);
  const result = await adminService.listUsers(organizationId, req.queryBuilder);
  res.status(200).json({ success: true, data: result.data, pagination: result.pagination });
});

export const updateUser = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const organizationId = requireOrganizationId(req);
  const user = await adminService.updateUser(req.params.id, organizationId, req.body);
  res.status(200).json({ success: true, data: user });
});

export const deleteUser = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.user!;
  const organizationId = requireOrganizationId(req);
  await adminService.deleteUser(req.params.id, organizationId, userId);
  res.status(204).send();
});

export const getOrgSettings = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const organizationId = requireOrganizationId(req);
  const org = await adminService.getOrganization(organizationId);
  res.status(200).json({ success: true, data: org });
});

export const updateOrgSettings = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const organizationId = requireOrganizationId(req);
  const org = await adminService.updateOrganization(organizationId, req.body);
  res.status(200).json({ success: true, data: org });
});
