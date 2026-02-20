import { Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as adminService from '../services/admin.service';
import { AuthenticatedRequest } from '../types';

export const listUsers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const users = await adminService.listUsers(organizationId);
  res.status(200).json({ success: true, data: users });
});

export const updateUser = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { organizationId } = req.user!;
  const user = await adminService.updateUser(req.params.id, organizationId, req.body);
  res.status(200).json({ success: true, data: user });
});

export const deleteUser = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId, organizationId } = req.user!;
  await adminService.deleteUser(req.params.id, organizationId, userId);
  res.status(204).send();
});
