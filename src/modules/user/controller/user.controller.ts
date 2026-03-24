import { Request, Response } from 'express';
import { UserService } from '../service/user.service';
import { AuthenticatedRequest } from '../../../common/interfaces';
import { ForbiddenException } from '../../../common/exceptions/http.exception';
import { Role } from '../../../common/enums';

export class UserController {
  private readonly userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  async findAll(_req: Request, res: Response): Promise<void> {
    const users = await this.userService.findAll();
    res.json({ success: true, data: users });
  }

  // Users can only view own profile, admins can view any
  async findById(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const id = parseInt(req.params.id, 10);
    if (user.role !== Role.ADMIN && user.userId !== id) {
      throw new ForbiddenException('Bạn chỉ có thể xem thông tin của mình');
    }
    const found = await this.userService.findById(id);
    res.json({ success: true, data: found });
  }

  // Users can only update own profile, admins can update any
  async update(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const id = parseInt(req.params.id, 10);
    if (user.role !== Role.ADMIN && user.userId !== id) {
      throw new ForbiddenException('Bạn chỉ có thể chỉnh sửa thông tin của mình');
    }
    // Non-admin cannot change role
    if (user.role !== Role.ADMIN && req.body.role) {
      delete req.body.role;
    }
    const updated = await this.userService.update(id, req.body);
    res.json({ success: true, data: updated });
  }

  async delete(req: Request, res: Response): Promise<void> {
    const id = parseInt(req.params.id, 10);
    await this.userService.delete(id);
    res.json({ success: true, message: 'User deleted' });
  }
}
