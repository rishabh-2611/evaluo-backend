import { ApiError } from '../utils/apiError';
import * as userRepository from '../repositories/user.repository';
import { UpdateUserInput } from '../schemas/admin.schema';

export const listUsers = (organizationId: string) => {
  return userRepository.findUsersByOrganization(organizationId);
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
