import { ApiError } from '../utils/apiError';
import * as organizationRepository from '../repositories/organization.repository';
import * as userRepository from '../repositories/user.repository';
import { CreateOrganizationInput, UpdateOrganizationInput } from '../schemas/organization.schema';
import { QueryBuilderResult, buildPagination } from '../middleware/queryBuilder';

// ── Mappers ──────────────────────────────────────────────────────────────────

function mapOrganization(org: {
  id: string;
  name: string;
  logo: string | null;
  website: string | null;
  contactEmail: string | null;
  address: string | null;
  contactNumber: string | null;
  createdAt: Date;
  updatedAt: Date;
  _count?: { users: number; exams: number };
}) {
  return {
    id: org.id,
    name: org.name,
    logo: org.logo,
    website: org.website,
    contactEmail: org.contactEmail,
    address: org.address,
    contactNumber: org.contactNumber,
    userCount: org._count?.users ?? 0,
    examCount: org._count?.exams ?? 0,
    createdAt: org.createdAt,
    updatedAt: org.updatedAt,
  };
}

// ── Service methods ──────────────────────────────────────────────────────────

export const listOrganizations = async (queryOptions?: QueryBuilderResult) => {
  const result = await organizationRepository.findAllOrganizations(queryOptions);
  return {
    data: result.data.map(mapOrganization),
    pagination: buildPagination(result.total, queryOptions ?? {
      where: {},
      orderBy: [],
      page: 1,
      pageSize: result.data.length,
      usedPagination: false,
    }),
  };
};

export const getOrganization = async (id: string) => {
  const [org, userBreakdown, examBreakdown, attemptCount] = await Promise.all([
    organizationRepository.findOrganizationById(id),
    organizationRepository.getOrganizationUserBreakdown(id),
    organizationRepository.getOrganizationExamBreakdown(id),
    organizationRepository.countOrganizationAttempts(id),
  ]);
  if (!org) throw new ApiError(404, 'Organization not found');

  const usersByRole = { ADMIN: 0, EXAMINER: 0, STUDENT: 0 };
  for (const row of userBreakdown) {
    if (row.role in usersByRole) {
      usersByRole[row.role as keyof typeof usersByRole] = row._count.role;
    }
  }

  const examsByStatus = { DRAFT: 0, PUBLISHED: 0, CLOSED: 0 };
  for (const row of examBreakdown) {
    examsByStatus[row.status as keyof typeof examsByStatus] = row._count.status;
  }

  return {
    ...mapOrganization(org),
    attemptCount,
    usersByRole,
    examsByStatus,
  };
};

export const createOrganization = async (input: CreateOrganizationInput) => {
  const existing = await organizationRepository.findOrganizationByName(input.name);
  if (existing) throw new ApiError(409, 'An organization with this name already exists');
  const org = await organizationRepository.createOrganization(input.name);
  return mapOrganization(org);
};

export const updateOrganization = async (id: string, input: UpdateOrganizationInput) => {
  const org = await organizationRepository.findOrganizationById(id);
  if (!org) throw new ApiError(404, 'Organization not found');

  if (input.name && input.name !== org.name) {
    const existing = await organizationRepository.findOrganizationByName(input.name);
    if (existing) throw new ApiError(409, 'An organization with this name already exists');
  }

  const updated = await organizationRepository.updateOrganization(id, input);
  return mapOrganization(updated);
};

export const deleteOrganization = async (id: string) => {
  const org = await organizationRepository.findOrganizationById(id);
  if (!org) throw new ApiError(404, 'Organization not found');
  await organizationRepository.deleteOrganization(id);
};

export const listOrganizationUsers = async (
  organizationId: string,
  queryOptions?: QueryBuilderResult
) => {
  const org = await organizationRepository.findOrganizationById(organizationId);
  if (!org) throw new ApiError(404, 'Organization not found');
  const result = await userRepository.findUsersByOrganization(organizationId, queryOptions);
  return {
    data: result.data,
    pagination: buildPagination(result.total, queryOptions ?? {
      where: {},
      orderBy: [],
      page: 1,
      pageSize: result.data.length,
      usedPagination: false,
    }),
  };
};

export const listAllUsers = async (queryOptions?: QueryBuilderResult) => {
  const result = await userRepository.findAllUsers(queryOptions);
  return {
    data: result.data,
    pagination: buildPagination(result.total, queryOptions ?? {
      where: {},
      orderBy: [],
      page: 1,
      pageSize: result.data.length,
      usedPagination: false,
    }),
  };
};

export const getPlatformMetrics = async () => {
  const [totalOrgs, totalUsers, totalExams, totalAttempts, roleBreakdown] = await Promise.all([
    organizationRepository.countAllOrganizations(),
    organizationRepository.countAllUsers(),
    organizationRepository.countAllExams(),
    organizationRepository.countAllAttempts(),
    organizationRepository.getPlatformUserRoleBreakdown(),
  ]);

  const usersByRole = { ADMIN: 0, EXAMINER: 0, STUDENT: 0 };
  for (const row of roleBreakdown) {
    if (row.role in usersByRole) {
      usersByRole[row.role as keyof typeof usersByRole] = row._count.role;
    }
  }

  return {
    totalOrganizations: totalOrgs,
    totalUsers,
    totalExams,
    totalAttempts,
    usersByRole,
  };
};
