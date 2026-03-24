import jwt, { SignOptions } from 'jsonwebtoken';
import { Response } from 'express';
import { EnvConfig } from '../../../config/env.config';
import { JwtPayload } from '../../../common/interfaces';

export class TokenService {
  generateAccessToken(payload: JwtPayload): string {
    const options: SignOptions = { expiresIn: EnvConfig.jwt.accessExpiresIn as jwt.SignOptions['expiresIn'] };
    return jwt.sign({ ...payload }, EnvConfig.jwt.accessSecret, options);
  }

  generateRefreshToken(payload: JwtPayload): string {
    const options: SignOptions = { expiresIn: EnvConfig.jwt.refreshExpiresIn as jwt.SignOptions['expiresIn'] };
    return jwt.sign({ ...payload }, EnvConfig.jwt.refreshSecret, options);
  }

  verifyRefreshToken(token: string): JwtPayload {
    return jwt.verify(token, EnvConfig.jwt.refreshSecret) as JwtPayload;
  }

  setTokenCookies(res: Response, accessToken: string, refreshToken: string): void {
    const cookieBase = {
      httpOnly: true,
      secure: EnvConfig.cookie.secure,
      sameSite: 'strict' as const,
      domain: EnvConfig.cookie.domain,
    };

    res.cookie('access_token', accessToken, {
      ...cookieBase,
      maxAge: 15 * 60 * 1000, // 15 min
    });

    res.cookie('refresh_token', refreshToken, {
      ...cookieBase,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/api/auth/refresh',
    });
  }

  clearTokenCookies(res: Response): void {
    res.clearCookie('access_token');
    res.clearCookie('refresh_token', { path: '/api/auth/refresh' });
  }
}
