import { ApiError } from '../utils/apiError';
import * as userRepository from '../repositories/user.repository';
import * as organizationRepository from '../repositories/organization.repository';
import { UpdateUserInput } from '../schemas/admin.schema';
import { UpdateOwnOrganizationInput } from '../schemas/organization.schema';
import { QueryBuilderResult, buildPagination } from '../middleware/queryBuilder';

export const listUsers = async (organizationId: string, queryOptions?: QueryBuilderResult) => {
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

export const updateUser = async (
  userId: string,
  organizationId: string,
  input: UpdateUserInput
) => {
  const user = await userRepository.findUserById(userId);
  if (!user || user.organizationId !== organizationId) {
    throw new ApiError(404, 'User not found');
  }

  return userRepository.updateUserById(userId, organizationId, input);
};

export const deleteUser = async (userId: string, organizationId: string, requestingUserId: string) => {
  if (userId === requestingUserId) {
    throw new ApiError(400, 'You cannot delete your own account');
  }

  const user = await userRepository.findUserById(userId);
  if (!user || user.organizationId !== organizationId) {
    throw new ApiError(404, 'User not found');
  }

  await userRepository.deleteUserById(userId, organizationId);
};

export const getOrganization = async (organizationId: string) => {
  const [org, userBreakdown, examBreakdown, attemptCount] = await Promise.all([
    organizationRepository.findOrganizationById(organizationId),
    organizationRepository.getOrganizationUserBreakdown(organizationId),
    organizationRepository.getOrganizationExamBreakdown(organizationId),
    organizationRepository.countOrganizationAttempts(organizationId),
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
    id: org.id,
    name: org.name,
    logo: org.logo,
    website: org.website,
    contactEmail: org.contactEmail,
    address: org.address,
    contactNumber: org.contactNumber,
    userCount: org._count.users,
    examCount: org._count.exams,
    attemptCount,
    usersByRole,
    examsByStatus,
    createdAt: org.createdAt,
    updatedAt: org.updatedAt,
  };
};

export const updateOrganization = async (
  organizationId: string,
  input: UpdateOwnOrganizationInput
) => {
  const org = await organizationRepository.findOrganizationById(organizationId);
  if (!org) throw new ApiError(404, 'Organization not found');

  if (input.name && input.name !== org.name) {
    const existing = await organizationRepository.findOrganizationByName(input.name);
    if (existing) throw new ApiError(409, 'An organization with this name already exists');
  }

  const updated = await organizationRepository.updateOrganization(organizationId, input);
  return {
    id: updated.id,
    name: updated.name,
    logo: updated.logo,
    website: updated.website,
    contactEmail: updated.contactEmail,
    address: updated.address,
    contactNumber: updated.contactNumber,
    userCount: updated._count.users,
    examCount: updated._count.exams,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
  };
};
