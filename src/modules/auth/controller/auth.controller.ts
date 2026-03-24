import { Request, Response } from 'express';
import { AuthService } from '../service/auth.service';
import { AuthenticatedRequest } from '../../../common/interfaces';

export class AuthController {
  private readonly authService: AuthService;

  constructor() {
    this.authService = new AuthService();
  }

  async register(req: Request, res: Response): Promise<void> {
    const user = await this.authService.register(req.body, res);
    res.status(201).json({ success: true, data: user });
  }

  async login(req: Request, res: Response): Promise<void> {
    const user = await this.authService.login(req.body, res);
    res.json({ success: true, data: user });
  }

  async refresh(req: Request, res: Response): Promise<void> {
    await this.authService.refresh(req.cookies?.refresh_token, res);
    res.json({ success: true, message: 'Token refreshed' });
  }

  async logout(_req: Request, res: Response): Promise<void> {
    this.authService.logout(res);
    res.json({ success: true, message: 'Logged out' });
  }

  async me(req: Request, res: Response): Promise<void> {
    const authReq = req as AuthenticatedRequest;
    res.json({ success: true, data: authReq.user });
  }
}
