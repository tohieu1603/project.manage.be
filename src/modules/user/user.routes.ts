import { Router } from 'express';
import { UserController } from './controller/user.controller';
import { authGuard, roleGuard } from '../../common/middleware/auth.middleware';
import { validateDto } from '../../common/middleware/validate.middleware';
import { UpdateUserDto } from './dto/update-user.dto';
import { asyncHandler } from '../../common/utils/async-handler';
import { Role } from '../../common/enums';

const router = Router();
const controller = new UserController();

// All user routes require authentication
router.use(authGuard as never);

router.get('/', roleGuard(Role.ADMIN) as never, asyncHandler((req, res) => controller.findAll(req, res)));
router.get('/:id', asyncHandler((req, res) => controller.findById(req, res)));
router.patch('/:id', validateDto(UpdateUserDto), asyncHandler((req, res) => controller.update(req, res)));
router.delete('/:id', roleGuard(Role.ADMIN) as never, asyncHandler((req, res) => controller.delete(req, res)));

export default router;
