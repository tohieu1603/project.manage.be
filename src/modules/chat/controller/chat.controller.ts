import { Request, Response } from 'express';
import { ChatService } from '../service/chat.service';
import { AuthenticatedRequest } from '../../../common/interfaces';

export class ChatController {
  private readonly chatService: ChatService;

  constructor() {
    this.chatService = new ChatService();
  }

  async createConversation(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const conv = await this.chatService.createConversation(user.userId);
    res.status(201).json({ success: true, data: conv });
  }

  async listConversations(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const convs = await this.chatService.listConversations(user.userId);
    res.json({ success: true, data: convs });
  }

  async getConversation(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const id = parseInt(req.params.id, 10);
    const conv = await this.chatService.getConversation(id, user.userId);
    res.json({ success: true, data: conv });
  }

  async sendMessage(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const id = parseInt(req.params.id, 10);
    const aiMessage = await this.chatService.sendMessage(id, user.userId, req.body.content);
    res.json({ success: true, data: aiMessage });
  }

  async deleteConversation(req: Request, res: Response): Promise<void> {
    const { user } = req as AuthenticatedRequest;
    const id = parseInt(req.params.id, 10);
    await this.chatService.deleteConversation(id, user.userId);
    res.json({ success: true, message: 'Conversation deleted' });
  }
}
