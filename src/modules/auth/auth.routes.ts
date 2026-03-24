import { Router } from 'express';
import { AuthController } from './controller/auth.controller';
import { validateDto } from '../../common/middleware/validate.middleware';
import { authGuard } from '../../common/middleware/auth.middleware';
import { asyncHandler } from '../../common/utils/async-handler';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

const router = Router();
const controller = new AuthController();

router.post('/register', validateDto(RegisterDto), asyncHandler((req, res) => controller.register(req, res)));
router.post('/login', validateDto(LoginDto), asyncHandler((req, res) => controller.login(req, res)));
router.post('/refresh', asyncHandler((req, res) => controller.refresh(req, res)));
router.post('/logout', asyncHandler((_req, res) => controller.logout(_req, res)));
router.get('/me', authGuard as never, asyncHandler((req, res) => controller.me(req, res)));

export default router;
