import { Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { ApiError } from '../utils/apiError';
import { AuthenticatedRequest } from '../types';

/**
 * Enforces that the caller belongs to an organization.
 *
 * - SUPER_ADMIN has no own organization; they must use /api/v1/super-admin routes.
 * - Any other authenticated role whose JWT is missing an organizationId is rejected
 *   with a clear 403 so the bug is surfaced immediately.
 *
 * After this middleware succeeds, all downstream code can safely assert
 * `req.user!.organizationId!` — the value is guaranteed to be a non-null string
 * that belongs to the authenticated user's organization.
 */
export const requireOrganizationContext = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    return next(new ApiError(401, 'Not authenticated'));
  }

  if (req.user.role === Role.SUPER_ADMIN) {
    return next(
      new ApiError(403, 'SUPER_ADMIN accounts must use /api/v1/super-admin routes')
    );
  }

  if (!req.user.organizationId) {
    // Should never happen for ADMIN/EXAMINER/STUDENT — indicates a corrupted token
    return next(new ApiError(403, 'Your account is not associated with any organization'));
  }

  next();
};
