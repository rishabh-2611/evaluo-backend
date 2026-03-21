import prisma from '../prisma/client';
import { Prisma, Role } from '@prisma/client';
import { QueryBuilderResult } from '../middleware/queryBuilder';

export const findAllOrganizations = async (options?: QueryBuilderResult) => {
  const where: Prisma.OrganizationWhereInput = {
    ...(options?.where as Prisma.OrganizationWhereInput),
  };

  const findManyArgs: Prisma.OrganizationFindManyArgs = {
    where,
    include: {
      _count: {
        select: { users: true, exams: true },
      },
    },
    orderBy:
      options?.orderBy && options.orderBy.length > 0
        ? (options.orderBy as Prisma.OrganizationOrderByWithRelationInput[])
        : [{ createdAt: 'desc' }],
    ...(options?.skip !== undefined ? { skip: options.skip } : {}),
    ...(options?.take !== undefined ? { take: options.take } : {}),
    ...(options?.select ? { select: options.select as Prisma.OrganizationSelect } : {}),
    ...(options?.include ? { include: options.include as Prisma.OrganizationInclude } : {}),
  };

  const [data, total] = await Promise.all([
    prisma.organization.findMany(findManyArgs),
    prisma.organization.count({ where }),
  ]);

  return { data, total };
};

export const findOrganizationById = (id: string) => {
  return prisma.organization.findUnique({
    where: { id },
    include: {
      _count: {
        select: { users: true, exams: true },
      },
    },
  });
};

export const findOrganizationByName = (name: string) => {
  return prisma.organization.findUnique({ where: { name } });
};

export const createOrganization = (name: string) => {
  return prisma.organization.create({
    data: { name },
    include: {
      _count: {
        select: { users: true, exams: true },
      },
    },
  });
};

export const updateOrganization = (
  id: string,
  data: {
    name?: string;
    logo?: string | null;
    website?: string | null;
    contactEmail?: string | null;
    address?: string | null;
    contactNumber?: string | null;
  }
) => {
  return prisma.organization.update({
    where: { id },
    data,
    include: {
      _count: {
        select: { users: true, exams: true },
      },
    },
  });
};

export const deleteOrganization = (id: string) => {
  return prisma.organization.delete({ where: { id } });
};

// ── Platform-level metric helpers ────────────────────────────────────────────

export const countAllOrganizations = () => prisma.organization.count();

export const countAllUsers = () =>
  prisma.user.count({ where: { NOT: { role: Role.SUPER_ADMIN } } });

export const countAllExams = () => prisma.exam.count();

export const countAllAttempts = () => prisma.examAttempt.count();

export const getPlatformUserRoleBreakdown = () =>
  prisma.user.groupBy({
    by: ['role'],
    where: { NOT: { role: Role.SUPER_ADMIN } },
    _count: { role: true },
  });

// ── Per-organization stat helpers ────────────────────────────────────────────

export const getOrganizationUserBreakdown = (organizationId: string) =>
  prisma.user.groupBy({
    by: ['role'],
    where: { organizationId },
    _count: { role: true },
  });

export const getOrganizationExamBreakdown = (organizationId: string) =>
  prisma.exam.groupBy({
    by: ['status'],
    where: { organizationId },
    _count: { status: true },
  });

export const countOrganizationAttempts = (organizationId: string) =>
  prisma.examAttempt.count({ where: { organizationId } });
