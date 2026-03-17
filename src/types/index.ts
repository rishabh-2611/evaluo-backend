import { Role } from '@prisma/client';
import { Request } from 'express';

export interface JwtPayload {
  userId: string;
  organizationId: string | null;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}
