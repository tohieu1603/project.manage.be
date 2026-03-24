import { Request, Response } from 'express';
import { ProjectService } from '../service/project.service';
import { AuthenticatedRequest } from '../../../common/interfaces';

export class ProjectController {
  private readonly projectService: ProjectService;

  constructor() {
    this.projectService = new ProjectService();
  }

  async create(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const project = await this.projectService.create(req.body, user.userId);
    res.status(201).json({ success: true, data: project });
  }

  async findAll(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const projects = await this.projectService.findAll(user.userId);
    res.json({ success: true, data: projects });
  }

  async findById(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const id = parseInt(req.params.id, 10);
    const project = await this.projectService.findById(id, user.userId);
    res.json({ success: true, data: project });
  }

  async retryAi(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const id = parseInt(req.params.id, 10);
    await this.projectService.retryAi(id, user.userId);
    res.json({ success: true, message: 'AI generation retried' });
  }

  async delete(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const id = parseInt(req.params.id, 10);
    await this.projectService.delete(id, user.userId);
    res.json({ success: true, message: 'Project deleted' });
  }
}
