import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from '../../user/entity/user.entity';
import { ProjectTask } from './project-task.entity';

export enum ProjectStatus {
  DRAFT = 'draft',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum AiStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  DONE = 'done',
  FAILED = 'failed',
}

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ length: 255 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ length: 255 })
  companyName!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  companySize!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  industry!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  duration!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  platform!: string | null;

  @Column({ type: 'text', nullable: true })
  requirements!: string | null;

  // AI-generated fields
  @Column({ type: 'enum', enum: AiStatus, default: AiStatus.PENDING })
  aiStatus!: AiStatus;

  @Column({ type: 'text', nullable: true })
  aiProjectPlan!: string | null;

  @Column({ type: 'text', nullable: true })
  aiReport!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  estimatedPrice!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  suggestedWorkflow!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  suggestedTeamSize!: string | null;

  @Column({ type: 'enum', enum: ProjectStatus, default: ProjectStatus.DRAFT })
  status!: ProjectStatus;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'createdById' })
  createdBy!: User;

  @Column()
  createdById!: number;

  @OneToMany(() => ProjectTask, (task) => task.project, { cascade: true })
  tasks!: ProjectTask[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
