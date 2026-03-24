import { Router } from 'express';
import { ProjectController } from './controller/project.controller';
import { authGuard } from '../../common/middleware/auth.middleware';
import { validateDto } from '../../common/middleware/validate.middleware';
import { asyncHandler } from '../../common/utils/async-handler';
import { CreateProjectDto } from './dto/create-project.dto';

const router = Router();
const controller = new ProjectController();

// All project routes require authentication
router.use(authGuard as never);

router.post('/', validateDto(CreateProjectDto), asyncHandler((req, res) => controller.create(req, res)));
router.get('/', asyncHandler((req, res) => controller.findAll(req, res)));
router.get('/:id', asyncHandler((req, res) => controller.findById(req, res)));
router.post('/:id/retry-ai', asyncHandler((req, res) => controller.retryAi(req, res)));
router.delete('/:id', asyncHandler((req, res) => controller.delete(req, res)));

export default router;
