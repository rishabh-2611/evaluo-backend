import { ApiError } from '../utils/apiError';
import { hashPassword, comparePassword } from '../utils/password';
import { signToken } from '../utils/jwt';
import * as userRepository from '../repositories/user.repository';
import { RegisterInput, LoginInput } from '../schemas/auth.schema';

export const register = async (input: RegisterInput) => {
  const { email, password, name, role, organizationName } = input;

  const existingUser = await userRepository.findUserByEmail(email);
  if (existingUser) {
    throw new ApiError(409, 'Email already registered');
  }

  const organization = await userRepository.findOrCreateOrganization(organizationName);
  const hashedPassword = await hashPassword(password);

  const user = await userRepository.createUser({
    email,
    password: hashedPassword,
    name,
    role,
    organizationId: organization.id,
  });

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
