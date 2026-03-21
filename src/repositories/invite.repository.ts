import { Role, InviteStatus } from '@prisma/client';
import { Prisma } from '@prisma/client';
import prisma from '../prisma/client';
import { QueryBuilderResult } from '../middleware/queryBuilder';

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

export const findInvitesByOrganization = async (
  organizationId: string,
  options?: QueryBuilderResult
) => {
  const where: Prisma.InviteWhereInput = {
    organizationId,
    ...(options?.where as Prisma.InviteWhereInput),
  };

  const findManyArgs: Prisma.InviteFindManyArgs = {
    where,
    include: { invitedBy: { select: { id: true, name: true, email: true } } },
    orderBy:
      options?.orderBy && options.orderBy.length > 0
        ? (options.orderBy as Prisma.InviteOrderByWithRelationInput[])
        : [{ createdAt: 'desc' }],
    ...(options?.skip !== undefined ? { skip: options.skip } : {}),
    ...(options?.take !== undefined ? { take: options.take } : {}),
    ...(options?.select ? { select: options.select as Prisma.InviteSelect } : {}),
    ...(options?.include ? { include: options.include as Prisma.InviteInclude } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.invite.findMany(findManyArgs),
    prisma.invite.count({ where }),
  ]);

  return { data, total };
};

export const updateInviteStatus = (id: string, status: InviteStatus) =>
  prisma.invite.update({ where: { id }, data: { status } });

export const findPendingInviteByEmailAndOrg = (email: string, organizationId: string) =>
  prisma.invite.findFirst({
    where: { email, organizationId, status: InviteStatus.PENDING },
  });
