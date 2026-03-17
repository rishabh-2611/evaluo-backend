import prisma from '../prisma/client';
import { Role } from '@prisma/client';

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

export const findUsersByOrganization = (organizationId: string) => {
  return prisma.user.findMany({
    where: { organizationId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      organizationId: true,
      createdAt: true,
      updatedAt: true,
    },
    orderBy: { createdAt: 'desc' },
  });
};

export const findAllUsers = () => {
  return prisma.user.findMany({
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
    orderBy: { createdAt: 'desc' },
  });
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
