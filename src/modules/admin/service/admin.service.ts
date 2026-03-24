import { AppDataSource } from '../../../config/database.config';
import { User } from '../../user/entity/user.entity';
import { Project } from '../../project/entity/project.entity';
import { Conversation } from '../../chat/entity/conversation.entity';
import { NotFoundException } from '../../../common/exceptions/http.exception';

export class AdminService {
  private readonly userRepo = AppDataSource.getRepository(User);
  private readonly projectRepo = AppDataSource.getRepository(Project);
  private readonly convRepo = AppDataSource.getRepository(Conversation);

  async getStats() {
    const [totalUsers, totalProjects, totalConversations] = await Promise.all([
      this.userRepo.count(),
      this.projectRepo.count(),
      this.convRepo.count(),
    ]);

    const projectsByStatus = await this.projectRepo
      .createQueryBuilder('p')
      .select('p.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('p.status')
      .getRawMany();

    const projectsByAiStatus = await this.projectRepo
      .createQueryBuilder('p')
      .select('p.aiStatus', 'aiStatus')
      .addSelect('COUNT(*)', 'count')
      .groupBy('p.aiStatus')
      .getRawMany();

    const recentUsers = await this.userRepo.find({
      order: { createdAt: 'DESC' },
      take: 5,
      select: ['id', 'name', 'email', 'role', 'createdAt'],
    });

    const recentProjects = await this.projectRepo.find({
      order: { createdAt: 'DESC' },
      take: 5,
      select: ['id', 'name', 'companyName', 'status', 'aiStatus', 'estimatedPrice', 'createdAt'],
    });

    return {
      totalUsers,
      totalProjects,
      totalConversations,
      projectsByStatus,
      projectsByAiStatus,
      recentUsers,
      recentProjects,
    };
  }

  async getAllUsers() {
    return this.userRepo.find({
      order: { createdAt: 'DESC' },
      select: ['id', 'name', 'email', 'role', 'isActive', 'createdAt', 'updatedAt'],
    });
  }

  async getAllProjects() {
    return this.projectRepo.find({
      order: { createdAt: 'DESC' },
      relations: ['tasks'],
    });
  }

  async deleteUser(id: number) {
    await this.userRepo.delete(id);
  }

  async getProjectById(id: number) {
    const project = await this.projectRepo.findOne({
      where: { id },
      relations: ['tasks', 'createdBy'],
    });
    if (!project) throw new NotFoundException(`Project ${id} not found`);
    // Strip password from createdBy
    if (project.createdBy) {
      const { password: _, ...safeUser } = project.createdBy as User & { password: string };
      (project as unknown as Record<string, unknown>).createdBy = safeUser;
    }
    return project;
  }

  async getUserById(id: number) {
    const user = await this.userRepo.findOne({
      where: { id },
      select: ['id', 'name', 'email', 'role', 'isActive', 'createdAt', 'updatedAt'],
    });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async updateUser(id: number, data: Partial<User>) {
    await this.userRepo.update(id, data);
    return this.getUserById(id);
  }

  async deleteProject(id: number) {
    await this.projectRepo.delete(id);
  }
}
