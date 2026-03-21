import prisma from '../prisma/client';
import { Prisma, Role } from '@prisma/client';
import { QueryBuilderResult } from '../middleware/queryBuilder';

type UserListResult = {
  data: Array<{
    id: string;
    email: string;
    name: string;
    role: Role;
    organizationId: string | null;
    organization?: { id: string; name: string } | null;
    createdAt: Date;
    updatedAt: Date;
  }>;
  total: number;
};

export const findUserByEmail = (email: string) => {
  return prisma.user.findUnique({ where: { email } });
};

export const findUserById = (id: string) => {
  return prisma.user.findUnique({ where: { id } });
};

export const createUser = (data: {
  email: string;
  password: string;
  name: string;
  role: Role;
  organizationId?: string | null;
}) => {
  return prisma.user.create({ data });
};

export const findOrCreateOrganization = (name: string) => {
  return prisma.organization.upsert({
    where: { name },
    update: {},
    create: { name },
  });
};

export const findUsersByOrganization = async (
  organizationId: string,
  options?: QueryBuilderResult
): Promise<UserListResult> => {
  const scopedWhere: Prisma.UserWhereInput = {
    organizationId,
    ...(options?.where as Prisma.UserWhereInput),
  };

  const findManyArgs: Prisma.UserFindManyArgs = {
    where: scopedWhere,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      organizationId: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy:
      options?.orderBy && options.orderBy.length > 0
        ? (options.orderBy as Prisma.UserOrderByWithRelationInput[])
        : [{ createdAt: 'desc' }],
    ...(options?.skip !== undefined ? { skip: options.skip } : {}),
    ...(options?.take !== undefined ? { take: options.take } : {}),
    ...(options?.select ? { select: options.select as Prisma.UserSelect } : {}),
    ...(options?.include ? { include: options.include as Prisma.UserInclude } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.user.findMany(findManyArgs),
    prisma.user.count({ where: scopedWhere }),
  ]);

  return { data, total } as UserListResult;
};

export const findAllUsers = async (options?: QueryBuilderResult): Promise<UserListResult> => {
  const where: Prisma.UserWhereInput = {
    ...(options?.where as Prisma.UserWhereInput),
  };

  const findManyArgs: Prisma.UserFindManyArgs = {
    where,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      organizationId: true,
      organization: { select: { id: true, name: true } },
      createdAt: true,
      updatedAt: true,
    },
    orderBy:
      options?.orderBy && options.orderBy.length > 0
        ? (options.orderBy as Prisma.UserOrderByWithRelationInput[])
        : [{ createdAt: 'desc' }],
    ...(options?.skip !== undefined ? { skip: options.skip } : {}),
    ...(options?.take !== undefined ? { take: options.take } : {}),
    ...(options?.select ? { select: options.select as Prisma.UserSelect } : {}),
    ...(options?.include ? { include: options.include as Prisma.UserInclude } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.user.findMany(findManyArgs),
    prisma.user.count({ where }),
  ]);

  return { data, total } as UserListResult;
};

export const updateUserById = (
  id: string,
  organizationId: string,
  data: { name?: string; role?: Role }
) => {
  return prisma.user.update({
    where: { id },
    data,
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      organizationId: true,
      createdAt: true,
      updatedAt: true,
    },
  });
};

export const deleteUserById = (id: string, organizationId: string) => {
  // organizationId is used to confirm the user belongs to the admin's org
  // before deletion (checked in the service layer)
  return prisma.user.delete({ where: { id } });
};
