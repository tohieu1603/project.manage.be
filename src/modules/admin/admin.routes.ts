import { Router } from 'express';
import { AdminController } from './controller/admin.controller';
import { authGuard, roleGuard } from '../../common/middleware/auth.middleware';
import { asyncHandler } from '../../common/utils/async-handler';
import { Role } from '../../common/enums';

const router = Router();
const controller = new AdminController();

// All admin routes require auth + ADMIN role
router.use(authGuard as never);
router.use(roleGuard(Role.ADMIN) as never);

router.get('/stats', asyncHandler((req, res) => controller.getStats(req, res)));

// Users CRUD
router.get('/users', asyncHandler((req, res) => controller.getAllUsers(req, res)));
router.get('/users/:id', asyncHandler((req, res) => controller.getUserById(req, res)));
router.patch('/users/:id', asyncHandler((req, res) => controller.updateUser(req, res)));
router.delete('/users/:id', asyncHandler((req, res) => controller.deleteUser(req, res)));

// Projects (admin can see ALL projects, not just own)
router.get('/projects', asyncHandler((req, res) => controller.getAllProjects(req, res)));
router.get('/projects/:id', asyncHandler((req, res) => controller.getProjectById(req, res)));
router.delete('/projects/:id', asyncHandler((req, res) => controller.deleteProject(req, res)));

export default router;
