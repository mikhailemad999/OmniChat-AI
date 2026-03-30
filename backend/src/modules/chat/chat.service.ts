import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Conversation } from '../../database/entities/conversation.entity';
import { Message, MessageRole } from '../../database/entities/message.entity';
import { AIService } from '../../ai/ai.service';
import { ContextManager } from '../../ai/context/context-manager';
import { RAGService } from '../../ai/rag/rag.service';
import { ToolRegistry } from '../../ai/tools/tool-registry';
import { RedisService } from '../../redis/redis.service';
import { ChatRequestDto } from './dto/chat-request.dto';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    @InjectRepository(Conversation)
    private conversationsRepository: Repository<Conversation>,
    @InjectRepository(Message)
    private messagesRepository: Repository<Message>,
    private aiService: AIService,
    private contextManager: ContextManager,
    private ragService: RAGService,
    private toolRegistry: ToolRegistry,
    private redisService: RedisService,
  ) {}

  async *streamResponse(
    userId: string,
    conversationId: string,
    chatRequest: ChatRequestDto,
  ): AsyncGenerator<string> {
    try {
      // Get conversation
      const conversation = await this.conversationsRepository.findOne({
        where: { id: conversationId, userId },
      });

      if (!conversation) {
        throw new NotFoundException('Conversation not found');
      }

      // Save user message
      const userMessage = await this.saveMessage(
        conversationId,
        MessageRole.USER,
        chatRequest.message,
      );

      // Build messages array
      const messages = await this.buildChatMessages(
        conversation,
        chatRequest.message,
        userId,
      );

      // Stream response
      let assistantContent = '';
      const options = {
        model: conversation.model,
        tools: this.toolRegistry.hasTools()
          ? this.toolRegistry.getToolDefinitions()
          : undefined,
      };

      for await (const chunk of this.aiService.streamChat(messages, options)) {
        assistantContent += chunk;
        yield chunk;
      }

      // Save assistant message
      await this.saveMessage(
        conversationId,
        MessageRole.ASSISTANT,
        assistantContent,
      );

      // Update context
      await this.contextManager.addMessagesToContext(conversationId, [
        { role: 'user', content: chatRequest.message },
        { role: 'assistant', content: assistantContent },
      ]);

      // Update conversation timestamp
      conversation.updatedAt = new Date();
      await this.conversationsRepository.save(conversation);

      this.logger.log(`Completed streaming for conversation: ${conversationId}`);
    } catch (error) {
      this.logger.error('Streaming error:', error);
      throw error;
    }
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    chatRequest: ChatRequestDto,
  ) {
    try {
      const conversation = await this.conversationsRepository.findOne({
        where: { id: conversationId, userId },
      });

      if (!conversation) {
        throw new NotFoundException('Conversation not found');
      }

      // Save user message
      await this.saveMessage(
        conversationId,
        MessageRole.USER,
        chatRequest.message,
      );

      // Build messages array
      const messages = await this.buildChatMessages(
        conversation,
        chatRequest.message,
        userId,
      );

      // Get response
      const options = {
        model: conversation.model,
        tools: this.toolRegistry.hasTools()
          ? this.toolRegistry.getToolDefinitions()
          : undefined,
      };

      const response = await this.aiService.chat(messages, options);

      // Save assistant message
      const assistantMessage = await this.saveMessage(
        conversationId,
        MessageRole.ASSISTANT,
        response,
      );

      // Update context
      await this.contextManager.addMessagesToContext(conversationId, [
        { role: 'user', content: chatRequest.message },
        { role: 'assistant', content: response },
      ]);

      // Update conversation timestamp
      conversation.updatedAt = new Date();
      await this.conversationsRepository.save(conversation);

      return assistantMessage;
    } catch (error) {
      this.logger.error('Send message error:', error);
      throw error;
    }
  }

  private async buildChatMessages(
    conversation: Conversation,
    userMessage: string,
    userId: string,
  ) {
    // Get recent messages from database
    const recentMessages = await this.messagesRepository.find({
      where: { conversationId: conversation.id },
      order: { createdAt: 'DESC' },
      take: 20,
    });

    const chatHistory = recentMessages.reverse().map((msg) => ({
      role: msg.role as 'user' | 'assistant' | 'system',
      content: msg.content,
    }));

    // Try to build with RAG context
    return this.ragService.buildMessagesWithContext(
      conversation.systemPrompt || 'You are a helpful AI assistant.',
      userMessage,
      chatHistory,
      userId,
      conversation.id,
    );
  }

  private async saveMessage(
    conversationId: string,
    role: MessageRole,
    content: string,
    metadata?: Record<string, any>,
  ) {
    const message = this.messagesRepository.create({
      conversationId,
      role,
      content,
      metadata: metadata || {},
      tokenCount: Math.ceil(content.length / 4),
    });

    return this.messagesRepository.save(message);
  }

  async getMessages(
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

  async checkRateLimit(userId: string): Promise<boolean> {
    const result = await this.redisService.checkRateLimit(
      `chat:${userId}`,
      60000, // 1 minute
      30, // 30 requests per minute
    );
    return result.allowed;
  }
}
