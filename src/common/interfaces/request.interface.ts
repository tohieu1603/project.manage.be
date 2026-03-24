import { Request } from 'express';
import { Role } from '../enums';

export interface JwtPayload {
  userId: number;
  email: string;
  role: Role;
}

export interface AuthenticatedRequest extends Request {
  user: JwtPayload;
}
