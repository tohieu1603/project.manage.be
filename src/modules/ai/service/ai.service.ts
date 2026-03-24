import { EnvConfig } from '../../../config/env.config';
import { logger } from '../../../config/logger.config';
import { HttpException } from '../../../common/exceptions/http.exception';

interface AiChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

// Service to interact with Kimi AI via OpenAI-compatible streaming API
export class AiService {
  private readonly apiUrl: string;
  private readonly apiKey: string;
  private readonly model: string;

  constructor() {
    this.apiUrl = EnvConfig.ai.apiUrl;
    this.apiKey = EnvConfig.ai.apiKey;
    this.model = EnvConfig.ai.model;
  }

  // Stream-based chat — collects chunks into full response string
  async chat(messages: AiChatMessage[]): Promise<string> {
    if (!this.apiKey || !this.apiUrl) {
      throw new HttpException(500, 'AI service not configured');
    }

    const url = `${this.apiUrl}/chat/completions`;
    logger.debug(`AI stream request to ${url} with model ${this.model}`);

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: 0.7,
        stream: true,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      logger.error(`AI API error [${response.status}]: ${errorText}`);
      throw new HttpException(502, `AI service error: ${response.status}`);
    }

    if (!response.body) {
      throw new HttpException(502, 'AI returned no stream body');
    }

    // Read SSE stream and collect content
    let fullContent = '';
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith('data: ')) continue;
        const data = trimmed.slice(6);
        if (data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data);
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) fullContent += delta;
        } catch {
          // skip malformed chunks
        }
      }
    }

    if (!fullContent) {
      throw new HttpException(502, 'AI returned empty response');
    }

    logger.debug(`AI stream response length: ${fullContent.length}`);
    return fullContent;
  }

  // Generate project plan, tasks, and report from user input
  async generateProject(input: {
    projectName: string;
    companyName: string;
    companySize?: string;
    industry?: string;
    description?: string;
    duration?: string;
    platform?: string;
    requirements?: string;
  }): Promise<{
    projectPlan: string;
    tasks: Array<{
      title: string;
      description: string;
      priority: string;
      estimatedHours: number;
      assignee: string;
    }>;
    report: string;
    estimatedPrice?: string;
    suggestedWorkflow?: string;
    suggestedTeamSize?: string;
  }> {
    const systemPrompt = `Phân tích dự án phần mềm, trả về JSON tiếng Việt dễ hiểu (không thuật ngữ kỹ thuật).

Format:
{"estimatedPrice":"khoảng giá VND","suggestedWorkflow":"quy trình đề xuất","suggestedTeamSize":"số người cần","projectPlan":"kế hoạch: mục tiêu, đội ngũ, giai đoạn, tiêu chí thành công","tasks":[{"title":"tên","description":"mô tả","priority":"low|medium|high|critical","estimatedHours":8,"assignee":"vai trò"}],"report":"báo cáo: tổng quan, chi phí chi tiết, thời gian, rủi ro, đề xuất"}

Yêu cầu: 5-8 tasks, projectPlan và report viết chi tiết, giá VND, CHỈ JSON.`;

    const fields = [
      `- Tên dự án: ${input.projectName}`,
      `- Công ty: ${input.companyName}`,
      input.companySize ? `- Quy mô công ty: ${input.companySize}` : '',
      input.industry ? `- Lĩnh vực: ${input.industry}` : '',
      input.description ? `- Mô tả: ${input.description}` : '',
      input.duration ? `- Thời gian: ${input.duration}` : '',
      input.platform ? `- Nền tảng: ${input.platform}` : '',
      input.requirements ? `- Yêu cầu: ${input.requirements}` : '',
    ].filter(Boolean).join('\n');

    const userPrompt = `Thông tin dự án:\n${fields}\n\nPhân tích và tạo kế hoạch, tasks, báo cáo, giá dự kiến.`;

    const content = await this.chat([
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt },
    ]);

    try {
      logger.debug(`AI raw response length: ${content.length}`);
      // Strip markdown code blocks if AI wraps response
      let cleaned = content.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
      // Extract JSON object if surrounded by extra text
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON object found in response');
      }
      cleaned = jsonMatch[0];

      // First try direct parse
      try {
        return JSON.parse(cleaned);
      } catch {
        // Fix common JSON issues: unescaped control chars inside string values
        // Replace literal newlines/tabs inside JSON strings with escaped versions
        const fixed = cleaned
          .replace(/\r\n/g, '\\n')
          .replace(/\r/g, '\\n')
          .replace(/\t/g, '\\t')
          // Fix double-escaped newlines
          .replace(/\\\\n/g, '\\n');
        return JSON.parse(fixed);
      }
    } catch (err) {
      logger.error(`Failed to parse AI response: ${(err as Error).message}`);
      logger.error(`Raw content (first 500): ${content.substring(0, 500)}`);
      throw new HttpException(502, 'AI returned invalid JSON format');
    }
  }
}
