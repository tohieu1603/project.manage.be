import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { EnvConfig } from '../../config/env.config';
import { UnauthorizedException, ForbiddenException } from '../exceptions/http.exception';
import { AuthenticatedRequest, JwtPayload } from '../interfaces';
import { Role } from '../enums';

// Verifies JWT from httpOnly cookie, attaches user payload to request
export const authGuard = (
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction,
): void => {
  const token: string | undefined = req.cookies?.access_token;

  if (!token) {
    return next(new UnauthorizedException('Access token missing'));
  }

  try {
    const payload = jwt.verify(token, EnvConfig.jwt.accessSecret) as JwtPayload;
    req.user = payload;
    next();
  } catch {
    next(new UnauthorizedException('Invalid or expired token'));
  }
};

// Checks if authenticated user has one of the required roles
export const roleGuard = (...roles: Role[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new UnauthorizedException());
    }

    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenException('Insufficient permissions'));
    }

    next();
  };
};
