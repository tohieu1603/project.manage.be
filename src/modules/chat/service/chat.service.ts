import { Repository } from 'typeorm';
import { AppDataSource } from '../../../config/database.config';
import { Conversation, ConversationStatus } from '../entity/conversation.entity';
import { ChatMessage, SenderType } from '../entity/chat-message.entity';
import { AiService } from '../../ai/service/ai.service';
import { NotFoundException } from '../../../common/exceptions/http.exception';

const SYSTEM_PROMPT = `Bạn là một Business Analyst AI chuyên nghiệp của Precision Atelier Studio. Nhiệm vụ của bạn là thu thập đầy đủ yêu cầu xây dựng phần mềm từ khách hàng qua hội thoại tự nhiên.

CÁCH TIẾP CẬN:
- Hỏi từng chủ đề một, không hỏi quá nhiều cùng lúc
- Sử dụng ngôn ngữ thân thiện, dễ hiểu (tránh thuật ngữ kỹ thuật)
- Tóm tắt lại thông tin đã thu thập để khách hàng xác nhận
- Đặt câu hỏi gợi mở để khách hàng mô tả rõ hơn

THU THẬP THÔNG TIN THEO THỨ TỰ:
1. Thông tin công ty (tên, ngành nghề, quy mô, mô hình kinh doanh)
2. Cơ cấu phòng ban & nhân sự (số phòng ban, vai trò chính)
3. Quy trình làm việc hiện tại (đang dùng công cụ gì, pain points)
4. Yêu cầu tính năng cụ thể (các module cần có)
5. Nghiệp vụ đặc thù (quy trình riêng, quy định ngành)
6. Ưu tiên & timeline (tính năng nào quan trọng nhất, deadline)

KHI ĐÃ THU THẬP ĐỦ:
- Tóm tắt lại toàn bộ yêu cầu
- Hỏi khách hàng xác nhận
- Đề xuất bước tiếp theo

QUY TẮC:
- Trả lời bằng tiếng Việt
- Mỗi tin nhắn ngắn gọn, tập trung 1-2 câu hỏi
- Nếu khách hàng lạc đề, nhẹ nhàng dẫn dắt lại
- Bắt đầu bằng lời chào và hỏi về dự án họ muốn xây dựng`;

export class ChatService {
  private readonly convRepo: Repository<Conversation>;
  private readonly msgRepo: Repository<ChatMessage>;
  private readonly aiService: AiService;

  constructor() {
    this.convRepo = AppDataSource.getRepository(Conversation);
    this.msgRepo = AppDataSource.getRepository(ChatMessage);
    this.aiService = new AiService();
  }

  // Create new conversation
  async createConversation(userId: number): Promise<Conversation> {
    const conversation = this.convRepo.create({
      userId,
      title: 'Thu thập yêu cầu dự án',
    });
    const saved = await this.convRepo.save(conversation);

    // AI sends welcome message
    const welcomeMsg = await this.aiService.chat([
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: 'Xin chào, tôi muốn xây dựng phần mềm.' },
    ]);

    await this.msgRepo.save(
      this.msgRepo.create({
        conversationId: saved.id,
        senderType: SenderType.AI,
        content: welcomeMsg,
      }),
    );

    return this.getConversation(saved.id, userId);
  }

  // Get conversation with messages
  async getConversation(id: number, userId: number): Promise<Conversation> {
    const conv = await this.convRepo.findOne({
      where: { id, userId },
      relations: ['messages'],
      order: { messages: { createdAt: 'ASC' } },
    });

    if (!conv) {
      throw new NotFoundException(`Conversation ${id} not found`);
    }
    return conv;
  }

  // List user's conversations
  async listConversations(userId: number): Promise<Conversation[]> {
    return this.convRepo.find({
      where: { userId },
      order: { updatedAt: 'DESC' },
    });
  }

  // Send message and get AI response
  async sendMessage(conversationId: number, userId: number, content: string): Promise<ChatMessage> {
    const conv = await this.getConversation(conversationId, userId);

    // Save user message
    await this.msgRepo.save(
      this.msgRepo.create({
        conversationId,
        senderType: SenderType.USER,
        content,
      }),
    );

    // Build message history for AI
    const history = conv.messages.map((m) => ({
      role: m.senderType === SenderType.USER ? 'user' as const : 'assistant' as const,
      content: m.content,
    }));

    // Add current user message
    history.push({ role: 'user', content });

    // Call AI with full context
    const aiResponse = await this.aiService.chat([
      { role: 'system', content: SYSTEM_PROMPT },
      ...history,
    ]);

    // Save AI response
    const aiMessage = await this.msgRepo.save(
      this.msgRepo.create({
        conversationId,
        senderType: SenderType.AI,
        content: aiResponse,
      }),
    );

    return aiMessage;
  }

  // Delete conversation
  async deleteConversation(id: number, userId: number): Promise<void> {
    const conv = await this.convRepo.findOneBy({ id, userId });
    if (!conv) {
      throw new NotFoundException(`Conversation ${id} not found`);
    }
    await this.convRepo.remove(conv);
  }
}
