import { Role } from '@prisma/client';

export interface UserModel {
  id: string;
  email: string;
  name: string;
  role: Role;
  organizationId: string;
  createdAt: Date;
  updatedAt: Date;
}

/** Safe public projection – password excluded */
export type PublicUser = Omit<UserModel, 'password'>;
