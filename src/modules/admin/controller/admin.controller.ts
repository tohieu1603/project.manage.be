import { Request, Response } from 'express';
import { AdminService } from '../service/admin.service';

export class AdminController {
  private readonly adminService: AdminService;

  constructor() {
    this.adminService = new AdminService();
  }

  async getStats(_req: Request, res: Response): Promise<void> {
    const stats = await this.adminService.getStats();
    res.json({ success: true, data: stats });
  }

  async getAllUsers(_req: Request, res: Response): Promise<void> {
    const users = await this.adminService.getAllUsers();
    res.json({ success: true, data: users });
  }

  async getUserById(req: Request, res: Response): Promise<void> {
    const user = await this.adminService.getUserById(parseInt(req.params.id, 10));
    res.json({ success: true, data: user });
  }

  async updateUser(req: Request, res: Response): Promise<void> {
    const user = await this.adminService.updateUser(parseInt(req.params.id, 10), req.body);
    res.json({ success: true, data: user });
  }

  async deleteUser(req: Request, res: Response): Promise<void> {
    await this.adminService.deleteUser(parseInt(req.params.id, 10));
    res.json({ success: true, message: 'User deleted' });
  }

  async getAllProjects(_req: Request, res: Response): Promise<void> {
    const projects = await this.adminService.getAllProjects();
    res.json({ success: true, data: projects });
  }

  async getProjectById(req: Request, res: Response): Promise<void> {
    const project = await this.adminService.getProjectById(parseInt(req.params.id, 10));
    res.json({ success: true, data: project });
  }

  async deleteProject(req: Request, res: Response): Promise<void> {
    await this.adminService.deleteProject(parseInt(req.params.id, 10));
    res.json({ success: true, message: 'Project deleted' });
  }
}
