import app from './app';
import { AppDataSource } from './config/database.config';
import { EnvConfig } from './config/env.config';
import { logger } from './config/logger.config';

const bootstrap = async (): Promise<void> => {
  try {
    await AppDataSource.initialize();
    logger.info('Database connected');

    app.listen(EnvConfig.port, () => {
      logger.info(`Server running on port ${EnvConfig.port} [${EnvConfig.nodeEnv}]`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

bootstrap();
