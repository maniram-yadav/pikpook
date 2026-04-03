import { Request, Response, NextFunction } from 'express';
import { AppError } from './errorHandler';

export const authorize = (...roles: string[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required', 401, 'AUTH_REQUIRED'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(
        new AppError('Insufficient permissions', 403, 'FORBIDDEN', {
          requiredRoles: roles,
          currentRole: req.user.role,
        }),
      );
      return;
    }

    next();
  };
};
