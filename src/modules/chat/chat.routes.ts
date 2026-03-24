import { Router } from 'express';
import { ChatController } from './controller/chat.controller';
import { authGuard } from '../../common/middleware/auth.middleware';
import { validateDto } from '../../common/middleware/validate.middleware';
import { SendMessageDto } from './dto/send-message.dto';
import { asyncHandler } from '../../common/utils/async-handler';

const router = Router();
const controller = new ChatController();

router.use(authGuard as never);

router.post('/', asyncHandler((req, res) => controller.createConversation(req, res)));
router.get('/', asyncHandler((req, res) => controller.listConversations(req, res)));
router.get('/:id', asyncHandler((req, res) => controller.getConversation(req, res)));
router.post('/:id/messages', validateDto(SendMessageDto), asyncHandler((req, res) => controller.sendMessage(req, res)));
router.delete('/:id', asyncHandler((req, res) => controller.deleteConversation(req, res)));

export default router;
