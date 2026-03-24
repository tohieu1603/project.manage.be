import { DataSource } from 'typeorm';
import { EnvConfig } from './env.config';
import { User } from '../modules/user/entity/user.entity';
import { Project } from '../modules/project/entity/project.entity';
import { ProjectTask } from '../modules/project/entity/project-task.entity';
import { Conversation } from '../modules/chat/entity/conversation.entity';
import { ChatMessage } from '../modules/chat/entity/chat-message.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: EnvConfig.db.host,
  port: EnvConfig.db.port,
  username: EnvConfig.db.username,
  password: EnvConfig.db.password,
  database: EnvConfig.db.name,
  synchronize: !EnvConfig.isProduction,
  logging: !EnvConfig.isProduction,
  entities: [User, Project, ProjectTask, Conversation, ChatMessage],
  migrations: [],
  subscribers: [],
});
