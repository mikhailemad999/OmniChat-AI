import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../../database/entities/conversation.entity';
import { Message } from '../../database/entities/message.entity';
import { CreateConversationDto } from './dto/create-conversation.dto';
import { UpdateConversationDto } from './dto/update-conversation.dto';

@Injectable()
export class ConversationsService {
  private readonly logger = new Logger(ConversationsService.name);

  constructor(
    @InjectRepository(Conversation)
    private conversationsRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
  ) {}

  async create(userId: string, createDto: CreateConversationDto) {
    const conversation = this.conversationsRepository.create({
      userId,
      ...createDto,
    });

    return this.conversationsRepository.save(conversation);
  }

  async findAll(
    userId: string,
    options?: { page?: number; limit?: number; search?: string },
  ) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.conversationsRepository
      .createQueryBuilder('conversation')
      .where('conversation.userId = :userId', { userId })
      .andWhere('conversation.isArchived = :isArchived', { isArchived: false });

    if (options?.search) {
      queryBuilder.andWhere(
        '(conversation.title ILIKE :search OR conversation.systemPrompt ILIKE :search)',
        { search: `%${options.search}%` },
      );
    }

    const [conversations, total] = await queryBuilder
      .orderBy('conversation.isPinned', 'DESC')
      .addOrderBy('conversation.updatedAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    // Get message counts for each conversation
    const conversationsWithCounts = await Promise.all(
      conversations.map(async (conv) => {
        const messageCount = await this.messagesRepository.count({
          where: { conversationId: conv.id },
        });
        return { ...conv, messageCount };
      }),
    );

    return {
      data: conversationsWithCounts,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findById(id: string, userId: string) {
    const conversation = await this.conversationsRepository.findOne({
      where: { id, userId },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return conversation;
  }

  async update(id: string, userId: string, updateDto: UpdateConversationDto) {
    const conversation = await this.findById(id, userId);

    Object.assign(conversation, updateDto);
    return this.conversationsRepository.save(conversation);
  }

  async remove(id: string, userId: string) {
    const conversation = await this.findById(id, userId);
    await this.conversationsRepository.remove(conversation);
  }

  async togglePin(id: string, userId: string) {
    const conversation = await this.findById(id, userId);
    conversation.isPinned = !conversation.isPinned;
    return this.conversationsRepository.save(conversation);
  }

  async toggleArchive(id: string, userId: string) {
    const conversation = await this.findById(id, userId);
    conversation.isArchived = !conversation.isArchived;
    return this.conversationsRepository.save(conversation);
  }

  async getStats(userId: string) {
    const totalConversations = await this.conversationsRepository.count({
      where: { userId },
    });

    const totalMessages = await this.messagesRepository
      .createQueryBuilder('message')
      .innerJoin('message.conversation', 'conversation')
      .where('conversation.userId = :userId', { userId })
      .getCount();

    return {
      totalConversations,
      totalMessages,
    };
  }

  async search(userId: string, query: string, limit: number = 10) {
    return this.conversationsRepository
      .createQueryBuilder('conversation')
      .where('conversation.userId = :userId', { userId })
      .andWhere(
        '(conversation.title ILIKE :query OR conversation.systemPrompt ILIKE :query)',
        { query: `%${query}%` },
      )
      .orderBy('conversation.updatedAt', 'DESC')
      .take(limit)
      .getMany();
  }
}
