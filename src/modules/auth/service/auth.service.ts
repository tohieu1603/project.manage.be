import { Response } from 'express';
import { instanceToPlain } from 'class-transformer';
import { UserService } from '../../user/service/user.service';
import { TokenService } from './token.service';
import { LoginDto } from '../dto/login.dto';
import { RegisterDto } from '../dto/register.dto';
import { JwtPayload } from '../../../common/interfaces';
import { UnauthorizedException } from '../../../common/exceptions/http.exception';

export class AuthService {
  private readonly userService: UserService;
  private readonly tokenService: TokenService;

  constructor() {
    this.userService = new UserService();
    this.tokenService = new TokenService();
  }

  async register(dto: RegisterDto, res: Response): Promise<Record<string, unknown>> {
    const user = await this.userService.create(dto);
    const payload: JwtPayload = {
      userId: user['id'] as number,
      email: user['email'] as string,
      role: user['role'] as JwtPayload['role'],
    };

    this.setTokens(res, payload);
    return user;
  }

  async login(dto: LoginDto, res: Response): Promise<Record<string, unknown>> {
    const user = await this.userService.findByEmail(dto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isValid = await this.userService.validatePassword(user, dto.password);
    if (!isValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }

    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    this.setTokens(res, payload);
    return instanceToPlain(user) as Record<string, unknown>;
  }

  async refresh(refreshToken: string | undefined, res: Response): Promise<void> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token missing');
    }

    try {
      const payload = this.tokenService.verifyRefreshToken(refreshToken);
      const newPayload: JwtPayload = {
        userId: payload.userId,
        email: payload.email,
        role: payload.role,
      };
      this.setTokens(res, newPayload);
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  logout(res: Response): void {
    this.tokenService.clearTokenCookies(res);
  }

  private setTokens(res: Response, payload: JwtPayload): void {
    const accessToken = this.tokenService.generateAccessToken(payload);
    const refreshToken = this.tokenService.generateRefreshToken(payload);
    this.tokenService.setTokenCookies(res, accessToken, refreshToken);
  }
}
