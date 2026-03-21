import { Role, InviteStatus } from '@prisma/client';
import { ApiError } from '../utils/apiError';
import * as inviteRepository from '../repositories/invite.repository';
import * as userRepository from '../repositories/user.repository';
import { sendInviteEmail } from './email.service';
import { QueryBuilderResult, buildPagination } from '../middleware/queryBuilder';

const INVITE_EXPIRY_DAYS = 7;

function mapInvite(invite: {
  id: string;
  email: string;
  role: Role;
  organizationId: string;
  token: string;
  status: InviteStatus;
  invitedById: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
  invitedBy?: { id: string; name: string; email: string };
}) {
  return {
    id: invite.id,
    email: invite.email,
    role: invite.role,
    organizationId: invite.organizationId,
    token: invite.token,
    status: invite.status,
    expiresAt: invite.expiresAt,
    createdAt: invite.createdAt,
    invitedBy: invite.invitedBy,
  };
}

export const createInvite = async (
  input: { email: string; role: Role },
  invitedById: string,
  organizationId: string,
) => {
  // Prevent inviting an already-registered email in this org
  const existingUser = await userRepository.findUserByEmail(input.email);
  if (existingUser && existingUser.organizationId === organizationId) {
    throw new ApiError(409, 'This email is already a member of your organization');
  }

  // Prevent duplicate pending invites
  const existingInvite = await inviteRepository.findPendingInviteByEmailAndOrg(
    input.email,
    organizationId,
  );
  if (existingInvite) {
    throw new ApiError(409, 'A pending invitation already exists for this email');
  }

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + INVITE_EXPIRY_DAYS);

  const invite = await inviteRepository.createInvite({
    email: input.email,
    role: input.role,
    organizationId,
    invitedById,
    expiresAt,
  });

  await sendInviteEmail({
    toEmail: invite.email,
    toName: invite.email.split('@')[0],
    inviterName: invite.invitedBy.name,
    organizationName: invite.organization.name,
    role: invite.role,
    inviteToken: invite.token,
  });

  return mapInvite(invite);
};

export const listInvites = async (
  organizationId: string,
  queryOptions?: QueryBuilderResult
) => {
  const result = await inviteRepository.findInvitesByOrganization(organizationId, queryOptions);
  return {
    data: result.data.map(mapInvite),
    pagination: buildPagination(result.total, queryOptions ?? {
      where: {},
      orderBy: [],
      page: 1,
      pageSize: result.data.length,
      usedPagination: false,
    }),
  };
};

export const revokeInvite = async (inviteId: string, organizationId: string) => {
  // Re-fetch to scope by org
  const invites = await inviteRepository.findInvitesByOrganization(organizationId);
  const invite = invites.data.find((i) => i.id === inviteId);
  if (!invite) throw new ApiError(404, 'Invite not found');
  if (invite.status !== InviteStatus.PENDING) {
    throw new ApiError(400, 'Only pending invites can be revoked');
  }
  await inviteRepository.updateInviteStatus(inviteId, InviteStatus.REVOKED);
};

export const getInviteByToken = async (token: string) => {
  const invite = await inviteRepository.findInviteByToken(token);
  if (!invite) throw new ApiError(404, 'Invitation not found');
  if (invite.status !== InviteStatus.PENDING) {
    throw new ApiError(400, 'This invitation has already been used or revoked');
  }
  if (invite.expiresAt < new Date()) {
    await inviteRepository.updateInviteStatus(invite.id, InviteStatus.EXPIRED);
    throw new ApiError(400, 'This invitation has expired');
  }
  return {
    email: invite.email,
    role: invite.role,
    organizationName: invite.organization.name,
  };
};
