import { Role, InviteStatus } from '@prisma/client';
import prisma from '../prisma/client';

export const createInvite = (data: {
  email: string;
  role: Role;
  organizationId: string;
  invitedById: string;
  expiresAt: Date;
}) =>
  prisma.invite.create({
    data,
    include: {
      organization: { select: { name: true } },
      invitedBy: { select: { id: true, name: true, email: true } },
    },
  });

export const findInviteByToken = (token: string) =>
  prisma.invite.findUnique({
    where: { token },
    include: { organization: { select: { name: true } } },
  });

export const findInvitesByOrganization = (organizationId: string) =>
  prisma.invite.findMany({
    where: { organizationId },
    include: { invitedBy: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });

export const updateInviteStatus = (id: string, status: InviteStatus) =>
  prisma.invite.update({ where: { id }, data: { status } });

export const findPendingInviteByEmailAndOrg = (email: string, organizationId: string) =>
  prisma.invite.findFirst({
    where: { email, organizationId, status: InviteStatus.PENDING },
  });
