import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message, MessageRole } from '../../database/entities/message.entity';
import { Conversation } from '../../database/entities/conversation.entity';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
    @InjectRepository(Conversation)
    private conversationsRepository: Repository<Conversation>,
  ) {}

  async create(
    conversationId: string,
    userId: string,
    data: {
      role: MessageRole;
      content: string;
      metadata?: Record<string, any>;
      attachments?: any[];
    },
  ) {
    // Verify conversation belongs to user
    const conversation = await this.conversationsRepository.findOne({
      where: { id: conversationId, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    const message = this.messagesRepository.create({
      conversationId,
      role: data.role,
      content: data.content,
      metadata: data.metadata || {},
      attachments: data.attachments || [],
      tokenCount: Math.ceil(data.content.length / 4),
    });

    const saved = await this.messagesRepository.save(message);

    // Update conversation timestamp
    conversation.updatedAt = new Date();
    await this.conversationsRepository.save(conversation);

    return saved;
  }

  async findByConversation(
    conversationId: string,
    userId: string,
    options?: { page?: number; limit?: number },
  ) {
    const page = options?.page || 1;
    const limit = options?.limit || 50;

    // Verify conversation belongs to user
    const conversation = await this.conversationsRepository.findOne({
      where: { id: conversationId, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    const [messages, total] = await this.messagesRepository.findAndCount({
      where: { conversationId },
      order: { createdAt: 'ASC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data: messages,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string, userId: string) {
    const message = await this.messagesRepository.findOne({
      where: { id },
      relations: ['conversation'],
    });

    if (!message || message.conversation.userId !== userId) {
      throw new NotFoundException('Message not found');
    }

    return message;
  }

  async remove(id: string, userId: string) {
    const message = await this.findById(id, userId);
    await this.messagesRepository.remove(message);
  }

  async getStats(conversationId: string) {
    const totalMessages = await this.messagesRepository.count({
      where: { conversationId },
    });

    const totalTokens = await this.messagesRepository
      .createQueryBuilder('message')
      .select('SUM(message.tokenCount)', 'total')
      .where('message.conversationId = :conversationId', { conversationId })
      .getRawOne();

    return {
      totalMessages,
      totalTokens: parseInt(totalTokens?.total || '0', 10),
    };
  }
}
