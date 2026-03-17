import { Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import * as organizationService from '../services/organization.service';
import * as inviteService from '../services/invite.service';
import { AuthenticatedRequest } from '../types';

export const getPlatformMetrics = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  const metrics = await organizationService.getPlatformMetrics();
  res.status(200).json({ success: true, data: metrics });
});

export const listOrganizations = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  const orgs = await organizationService.listOrganizations();
  res.status(200).json({ success: true, data: orgs });
});

export const getOrganization = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const org = await organizationService.getOrganization(req.params.id);
  res.status(200).json({ success: true, data: org });
});

export const createOrganization = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const org = await organizationService.createOrganization(req.body);
  res.status(201).json({ success: true, data: org });
});

export const updateOrganization = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const org = await organizationService.updateOrganization(req.params.id, req.body);
  res.status(200).json({ success: true, data: org });
});

export const deleteOrganization = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  await organizationService.deleteOrganization(req.params.id);
  res.status(204).send();
});

export const listOrganizationUsers = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const users = await organizationService.listOrganizationUsers(req.params.id);
  res.status(200).json({ success: true, data: users });
});

export const listAllUsers = asyncHandler(async (_req: AuthenticatedRequest, res: Response) => {
  const users = await organizationService.listAllUsers();
  res.status(200).json({ success: true, data: users });
});

// ── Org-scoped invite management (SUPER_ADMIN) ───────────────────────────────

export const listOrgInvites = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const invites = await inviteService.listInvites(req.params.id);
  res.status(200).json({ success: true, data: invites });
});

export const createOrgInvite = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.user!;
  const invite = await inviteService.createInvite(req.body, userId, req.params.id);
  res.status(201).json({ success: true, data: invite });
});

export const revokeOrgInvite = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  await inviteService.revokeInvite(req.params.inviteId, req.params.id);
  res.status(204).send();
});
