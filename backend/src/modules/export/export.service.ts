import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../../database/entities/conversation.entity';
import { Message } from '../../database/entities/message.entity';

@Injectable()
export class ExportService {
  private readonly logger = new Logger(ExportService.name);

  constructor(
    @InjectRepository(Conversation)
    private conversationsRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
  ) {}

  async exportToMarkdown(conversationId: string, userId: string) {
    const conversation = await this.conversationsRepository.findOne({
      where: { id: conversationId, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    const messages = await this.messagesRepository.find({
      where: { conversationId },
      order: { createdAt: 'ASC' },
    });

    let markdown = `# ${conversation.title || 'Untitled Conversation'}\n\n`;
    markdown += `**Model**: ${conversation.model}\n`;
    markdown += `**Created**: ${conversation.createdAt.toISOString()}\n`;
    markdown += `**Messages**: ${messages.length}\n\n`;
    markdown += `---\n\n`;

    for (const message of messages) {
      const roleLabel =
        message.role === 'user'
          ? '👤 User'
          : message.role === 'assistant'
            ? '🤖 Assistant'
            : '⚙️ System';

      markdown += `## ${roleLabel}\n\n`;
      markdown += `${message.content}\n\n`;
      markdown += `*${message.createdAt.toISOString()}*\n\n`;
      markdown += `---\n\n`;
    }

    markdown += `\n*Exported from OmniChat AI*\n`;

    return {
      content: markdown,
      filename: `${conversation.title || 'conversation'}-${Date.now()}.md`,
      mimeType: 'text/markdown',
    };
  }

  async exportToPDF(conversationId: string, userId: string) {
    const conversation = await this.conversationsRepository.findOne({
      where: { id: conversationId, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    const messages = await this.messagesRepository.find({
      where: { conversationId },
      order: { createdAt: 'ASC' },
    });

    // Build HTML for PDF generation
    const html = this.buildPDFTemplate(conversation, messages);

    return {
      content: html,
      filename: `${conversation.title || 'conversation'}-${Date.now()}.pdf`,
      mimeType: 'application/pdf',
    };
  }

  private buildPDFTemplate(conversation: Conversation, messages: Message[]) {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>${conversation.title || 'Conversation'}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 20px;
      line-height: 1.6;
    }
    .header {
      border-bottom: 2px solid #e5e7eb;
      padding-bottom: 20px;
      margin-bottom: 20px;
    }
    .header h1 {
      margin: 0;
      color: #1f2937;
    }
    .header p {
      color: #6b7280;
      margin: 5px 0;
    }
    .message {
      margin-bottom: 20px;
      padding: 15px;
      border-radius: 8px;
    }
    .user {
      background-color: #f3f4f6;
    }
    .assistant {
      background-color: #eff6ff;
    }
    .role {
      font-weight: bold;
      margin-bottom: 10px;
      color: #374151;
    }
    .content {
      white-space: pre-wrap;
    }
    .timestamp {
      font-size: 12px;
      color: #9ca3af;
      margin-top: 10px;
    }
    .footer {
      text-align: center;
      color: #9ca3af;
      font-size: 12px;
      margin-top: 40px;
      padding-top: 20px;
      border-top: 1px solid #e5e7eb;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>${conversation.title || 'Conversation'}</h1>
    <p><strong>Model:</strong> ${conversation.model}</p>
    <p><strong>Created:</strong> ${conversation.createdAt.toISOString()}</p>
    <p><strong>Messages:</strong> ${messages.length}</p>
  </div>

  ${messages
    .map(
      (msg) => `
    <div class="message ${msg.role}">
      <div class="role">${msg.role === 'user' ? '👤 User' : msg.role === 'assistant' ? '🤖 Assistant' : '⚙️ System'}</div>
      <div class="content">${this.escapeHtml(msg.content)}</div>
      <div class="timestamp">${msg.createdAt.toISOString()}</div>
    </div>
  `,
    )
    .join('')}

  <div class="footer">
    Exported from OmniChat AI
  </div>
</body>
</html>
    `;
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
}
