import { Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as inviteService from '../services/invite.service';
import { AuthenticatedRequest } from '../types';
import { ApiError } from '../utils/apiError';

function requireOrganizationId(req: AuthenticatedRequest): string {
  const { organizationId } = req.user!;
  if (!organizationId) throw new ApiError(400, 'Organization context is required');
  return organizationId;
}

export const createInvite = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.user!;
  const organizationId = requireOrganizationId(req);
  const invite = await inviteService.createInvite(req.body, userId, organizationId);
  res.status(201).json({ success: true, data: invite });
});

export const listInvites = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const organizationId = requireOrganizationId(req);
  const result = await inviteService.listInvites(organizationId, req.queryBuilder);
  res.status(200).json({ success: true, data: result.data, pagination: result.pagination });
});

export const revokeInvite = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const organizationId = requireOrganizationId(req);
  await inviteService.revokeInvite(req.params.id, organizationId);
  res.status(204).send();
});
