import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { User } from '../../database/entities/user.entity';
import { Conversation } from '../../database/entities/conversation.entity';
import { Message } from '../../database/entities/message.entity';
import { ApiLog } from '../../database/entities/api-log.entity';
import { Plugin } from '../../database/entities/plugin.entity';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);
  private systemPrompt: string = 'You are a helpful AI assistant.';

  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Conversation)
    private conversationsRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
    @InjectRepository(ApiLog)
    private apiLogsRepository: Repository<ApiLog>,
    @InjectRepository(Plugin)
    private pluginsRepository: Repository<Plugin>,
  ) {}

  // User Management
  async getUsers(options?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
  }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;

    const queryBuilder = this.usersRepository.createQueryBuilder('user');

    if (options?.search) {
      queryBuilder.where(
        '(user.name ILIKE :search OR user.email ILIKE :search)',
        { search: `%${options.search}%` },
      );
    }

    if (options?.role) {
      queryBuilder.andWhere('user.role = :role', { role: options.role });
    }

    const [users, total] = await queryBuilder
      .orderBy('user.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: users.map((user) => {
        const { passwordHash, ...sanitized } = user;
        return sanitized;
      }),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async getUserById(id: string) {
    const user = await this.usersRepository.findOne({ where: { id } });
    if (!user) return null;
    const { passwordHash, ...sanitized } = user;
    return sanitized;
  }

  async updateUser(id: string, data: Partial<User>) {
    await this.usersRepository.update(id, data);
    return this.getUserById(id);
  }

  async deleteUser(id: string) {
    await this.usersRepository.delete(id);
  }

  // Statistics
  async getStats() {
    const totalUsers = await this.usersRepository.count();
    const activeUsers = await this.usersRepository.count({
      where: { isActive: true },
    });
    const totalConversations = await this.conversationsRepository.count();
    const totalMessages = await this.messagesRepository.count();

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const newUsersLast30Days = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.createdAt >= :date', { date: thirtyDaysAgo })
      .getCount();

    const newConversationsLast30Days = await this.conversationsRepository
      .createQueryBuilder('conversation')
      .where('conversation.createdAt >= :date', { date: thirtyDaysAgo })
      .getCount();

    // Popular models
    const popularModels = await this.conversationsRepository
      .createQueryBuilder('conversation')
      .select('conversation.model', 'model')
      .addSelect('COUNT(*)', 'count')
      .groupBy('conversation.model')
      .orderBy('count', 'DESC')
      .limit(5)
      .getRawMany();

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        newLast30Days: newUsersLast30Days,
      },
      conversations: {
        total: totalConversations,
        newLast30Days: newConversationsLast30Days,
      },
      messages: {
        total: totalMessages,
      },
      popularModels,
    };
  }

  // Conversations
  async getConversations(options?: {
    page?: number;
    limit?: number;
    userId?: string;
  }) {
    const page = options?.page || 1;
    const limit = options?.limit || 20;

    const queryBuilder = this.conversationsRepository
      .createQueryBuilder('conversation')
      .leftJoinAndSelect('conversation.user', 'user');

    if (options?.userId) {
      queryBuilder.where('conversation.userId = :userId', {
        userId: options.userId,
      });
    }

    const [conversations, total] = await queryBuilder
      .orderBy('conversation.updatedAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: conversations,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  // API Logs
  async getLogs(options?: {
    page?: number;
    limit?: number;
    userId?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const page = options?.page || 1;
    const limit = options?.limit || 50;

    const queryBuilder = this.apiLogsRepository
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.user', 'user');

    if (options?.userId) {
      queryBuilder.where('log.userId = :userId', { userId: options.userId });
    }

    if (options?.startDate && options?.endDate) {
      queryBuilder.andWhere('log.createdAt BETWEEN :start AND :end', {
        start: options.startDate,
        end: options.endDate,
      });
    }

    const [logs, total] = await queryBuilder
      .orderBy('log.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: logs,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async logApiCall(data: {
    userId?: string;
    method: string;
    path: string;
    statusCode: number;
    duration: number;
    userAgent?: string;
    ipAddress?: string;
  }) {
    const log = this.apiLogsRepository.create(data);
    await this.apiLogsRepository.save(log);
  }

  // System Prompt
  async getSystemPrompt() {
    return { prompt: this.systemPrompt };
  }

  async updateSystemPrompt(prompt: string) {
    this.systemPrompt = prompt;
    this.logger.log('System prompt updated');
    return { prompt: this.systemPrompt };
  }

  // Plugins
  async getPlugins() {
    return this.pluginsRepository.find({
      order: { name: 'ASC' },
    });
  }

  async updatePlugin(id: string, data: Partial<Plugin>) {
    await this.pluginsRepository.update(id, data);
    return this.pluginsRepository.findOne({ where: { id } });
  }

  // Usage Analytics
  async getUsageAnalytics(days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Daily active users
    const dailyActiveUsers = await this.messagesRepository
      .createQueryBuilder('message')
      .select('DATE(message.createdAt)', 'date')
      .addSelect('COUNT(DISTINCT conversation.userId)', 'users')
      .innerJoin('message.conversation', 'conversation')
      .where('message.createdAt >= :date', { date: startDate })
      .groupBy('DATE(message.createdAt)')
      .orderBy('date', 'ASC')
      .getRawMany();

    // Daily messages
    const dailyMessages = await this.messagesRepository
      .createQueryBuilder('message')
      .select('DATE(message.createdAt)', 'date')
      .addSelect('COUNT(*)', 'count')
      .where('message.createdAt >= :date', { date: startDate })
      .groupBy('DATE(message.createdAt)')
      .orderBy('date', 'ASC')
      .getRawMany();

    return {
      dailyActiveUsers,
      dailyMessages,
    };
  }
}
