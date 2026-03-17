import { Role, InviteStatus } from '@prisma/client';
import { ApiError } from '../utils/apiError';
import { hashPassword, comparePassword } from '../utils/password';
import { signToken } from '../utils/jwt';
import { env } from '../config/env';
import * as userRepository from '../repositories/user.repository';
import * as inviteRepository from '../repositories/invite.repository';
import { RegisterInput, RegisterSuperAdminInput, LoginInput } from '../schemas/auth.schema';

export const register = async (input: RegisterInput) => {
  const { email, password, name, inviteCode } = input;

  const invite = await inviteRepository.findInviteByToken(inviteCode);
  if (!invite) throw new ApiError(400, 'Invalid invitation code');
  if (invite.status !== InviteStatus.PENDING) {
    throw new ApiError(400, 'This invitation has already been used or revoked');
  }
  if (invite.expiresAt < new Date()) {
    await inviteRepository.updateInviteStatus(invite.id, InviteStatus.EXPIRED);
    throw new ApiError(400, 'This invitation has expired');
  }
  if (invite.email.toLowerCase() !== email.toLowerCase()) {
    throw new ApiError(400, 'Email address does not match the invitation');
  }

  const existingUser = await userRepository.findUserByEmail(email);
  if (existingUser) {
    throw new ApiError(409, 'Email already registered');
  }

  const hashedPassword = await hashPassword(password);

  const user = await userRepository.createUser({
    email,
    password: hashedPassword,
    name,
    role: invite.role,
    organizationId: invite.organizationId,
  });

  await inviteRepository.updateInviteStatus(invite.id, InviteStatus.ACCEPTED);

  const token = signToken({
    userId: user.id,
    organizationId: user.organizationId,
    role: user.role,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId,
    },
    token,
  };
};

export const registerSuperAdmin = async (input: RegisterSuperAdminInput) => {
  const { email, password, name, superAdminSecret } = input;

  if (!env.SUPER_ADMIN_SECRET || superAdminSecret !== env.SUPER_ADMIN_SECRET) {
    throw new ApiError(403, 'Invalid super admin secret');
  }

  const existingUser = await userRepository.findUserByEmail(email);
  if (existingUser) {
    throw new ApiError(409, 'Email already registered');
  }

  const hashedPassword = await hashPassword(password);
  const user = await userRepository.createUser({
    email,
    password: hashedPassword,
    name,
    role: Role.SUPER_ADMIN,
    organizationId: null,
  });

  const token = signToken({
    userId: user.id,
    organizationId: null,
    role: user.role,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId,
    },
    token,
  };
};

export const login = async (input: LoginInput) => {
  const { email, password } = input;

  const user = await userRepository.findUserByEmail(email);
  // Use the same error for both missing user and wrong password to prevent user enumeration
  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isPasswordValid = await comparePassword(password, user.password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const token = signToken({
    userId: user.id,
    organizationId: user.organizationId,
    role: user.role,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId,
    },
    token,
  };
};

export const getMe = async (userId: string) => {
  const user = await userRepository.findUserById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    organizationId: user.organizationId,
  };
};
