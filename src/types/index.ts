import { Role } from '@prisma/client';
import { Request } from 'express';
import type { QueryBuilderResult } from '../middleware/queryBuilder';

export interface JwtPayload {
  userId: string;
  organizationId: string | null;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
}

declare module 'express-serve-static-core' {
  interface Request {
    queryBuilder?: QueryBuilderResult;
  }
}
