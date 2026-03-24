import { Repository } from 'typeorm';
import { AppDataSource } from '../../../config/database.config';
import { Project, AiStatus } from '../entity/project.entity';
import { ProjectTask, TaskPriority } from '../entity/project-task.entity';
import { CreateProjectDto } from '../dto/create-project.dto';
import { AiService } from '../../ai/service/ai.service';
import { NotFoundException } from '../../../common/exceptions/http.exception';
import { logger } from '../../../config/logger.config';

export class ProjectService {
  private readonly projectRepo: Repository<Project>;
  private readonly taskRepo: Repository<ProjectTask>;
  private readonly aiService: AiService;

  constructor() {
    this.projectRepo = AppDataSource.getRepository(Project);
    this.taskRepo = AppDataSource.getRepository(ProjectTask);
    this.aiService = new AiService();
  }

  // Step 1: Save project instantly, return to user fast
  async create(dto: CreateProjectDto, userId: number): Promise<Project> {
    const project = this.projectRepo.create({
      name: dto.projectName,
      description: dto.description ?? null,
      companyName: dto.companyName,
      companySize: dto.companySize ?? null,
      industry: dto.industry ?? null,
      duration: dto.duration ?? null,
      platform: dto.platform ?? null,
      requirements: dto.requirements ?? null,
      aiStatus: AiStatus.PENDING,
      createdById: userId,
    });

    const saved = await this.projectRepo.save(project);

    // Step 2: Trigger AI generation in background (don't await)
    this.generateAiContent(saved.id, dto).catch((err) => {
      logger.error(`AI generation failed for project ${saved.id}: ${err.message}`);
    });

    return saved;
  }

  // Background AI generation
  private async generateAiContent(projectId: number, dto: CreateProjectDto): Promise<void> {
    await this.projectRepo.update(projectId, { aiStatus: AiStatus.PROCESSING });

    try {
      const aiResult = await this.aiService.generateProject({
        projectName: dto.projectName,
        companyName: dto.companyName,
        companySize: dto.companySize,
        industry: dto.industry,
        description: dto.description,
        duration: dto.duration,
        platform: dto.platform,
        requirements: dto.requirements,
      });

      // Update project with AI content
      await this.projectRepo.update(projectId, {
        aiProjectPlan: aiResult.projectPlan,
        aiReport: aiResult.report,
        estimatedPrice: aiResult.estimatedPrice ?? null,
        suggestedWorkflow: aiResult.suggestedWorkflow ?? null,
        suggestedTeamSize: aiResult.suggestedTeamSize ?? null,
        aiStatus: AiStatus.DONE,
      });

      // Save AI-generated tasks
      const validPriorities = Object.values(TaskPriority);
      const tasks = aiResult.tasks.map((t, index) => {
        const priority = validPriorities.includes(t.priority as TaskPriority)
          ? (t.priority as TaskPriority)
          : TaskPriority.MEDIUM;

        return this.taskRepo.create({
          title: t.title,
          description: t.description,
          priority,
          estimatedHours: t.estimatedHours || null,
          assignee: t.assignee || null,
          orderIndex: index,
          projectId,
        });
      });

      await this.taskRepo.save(tasks);
      logger.info(`AI generation completed for project ${projectId}`);
    } catch (err) {
      await this.projectRepo.update(projectId, { aiStatus: AiStatus.FAILED });
      throw err;
    }
  }

  // Retry failed AI generation
  async retryAi(id: number, userId: number): Promise<void> {
    const project = await this.findById(id, userId);
    if (project.aiStatus !== AiStatus.FAILED) return;

    this.generateAiContent(project.id, {
      projectName: project.name,
      companyName: project.companyName,
      companySize: project.companySize ?? undefined,
      industry: project.industry ?? undefined,
      description: project.description ?? undefined,
      duration: project.duration ?? undefined,
      platform: project.platform ?? undefined,
      requirements: project.requirements ?? undefined,
    }).catch((err) => {
      logger.error(`AI retry failed for project ${id}: ${err.message}`);
    });
  }

  async findAll(userId: number): Promise<Project[]> {
    return this.projectRepo.find({
      where: { createdById: userId },
      order: { createdAt: 'DESC' },
      relations: ['tasks'],
    });
  }

  async findById(id: number, userId: number): Promise<Project> {
    const project = await this.projectRepo.findOne({
      where: { id, createdById: userId },
      relations: ['tasks'],
    });

    if (!project) {
      throw new NotFoundException(`Project with id ${id} not found`);
    }

    return project;
  }

  async delete(id: number, userId: number): Promise<void> {
    const project = await this.projectRepo.findOneBy({ id, createdById: userId });
    if (!project) {
      throw new NotFoundException(`Project with id ${id} not found`);
    }
    await this.projectRepo.remove(project);
  }
}
