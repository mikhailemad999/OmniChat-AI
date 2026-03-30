import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../../redis/redis.service';
import { Message } from '../providers/interfaces/llm-provider.interface';

@Injectable()
export class ContextManager {
  private readonly logger = new Logger(ContextManager.name);
  private readonly CONTEXT_TTL = 3600; // 1 hour
  private readonly MAX_CONTEXT_MESSAGES = 20;

  constructor(private redisService: RedisService) {}

  async getContext(conversationId: string): Promise<Message[]> {
    try {
      const key = `context:${conversationId}`;
      const context = await this.redisService.getJSON<Message[]>(key);
      return context || [];
    } catch (error) {
      this.logger.error('Error getting context:', error);
      return [];
    }
  }

  async addToContext(
    conversationId: string,
    message: Message,
  ): Promise<void> {
    try {
      const key = `context:${conversationId}`;
      const existing = await this.getContext(conversationId);

      existing.push(message);

      // Keep only the last N messages
      const trimmed = existing.slice(-this.MAX_CONTEXT_MESSAGES);

      await this.redisService.setJSON(key, trimmed, this.CONTEXT_TTL);

      this.logger.debug(
        `Added message to context for conversation ${conversationId}`,
      );
    } catch (error) {
      this.logger.error('Error adding to context:', error);
    }
  }

  async addMessagesToContext(
    conversationId: string,
    messages: Message[],
  ): Promise<void> {
    try {
      const key = `context:${conversationId}`;
      const existing = await this.getContext(conversationId);

      const combined = [...existing, ...messages];
      const trimmed = combined.slice(-this.MAX_CONTEXT_MESSAGES);

      await this.redisService.setJSON(key, trimmed, this.CONTEXT_TTL);

      this.logger.debug(
        `Added ${messages.length} messages to context for conversation ${conversationId}`,
      );
    } catch (error) {
      this.logger.error('Error adding messages to context:', error);
    }
  }

  async clearContext(conversationId: string): Promise<void> {
    try {
      const key = `context:${conversationId}`;
      await this.redisService.del(key);
      this.logger.debug(`Cleared context for conversation ${conversationId}`);
    } catch (error) {
      this.logger.error('Error clearing context:', error);
    }
  }

  async getContextSummary(conversationId: string): Promise<string | null> {
    try {
      const key = `context:summary:${conversationId}`;
      return await this.redisService.get(key);
    } catch (error) {
      this.logger.error('Error getting context summary:', error);
      return null;
    }
  }

  async setContextSummary(
    conversationId: string,
    summary: string,
  ): Promise<void> {
    try {
      const key = `context:summary:${conversationId}`;
      await this.redisService.set(key, summary, this.CONTEXT_TTL * 24); // 24 hours
    } catch (error) {
      this.logger.error('Error setting context summary:', error);
    }
  }

  async getContextTokens(conversationId: string): Promise<number> {
    const context = await this.getContext(conversationId);
    let total = 0;

    for (const message of context) {
      total += Math.ceil(message.content.length / 4);
    }

    return total;
  }

  async isContextFull(conversationId: string): Promise<boolean> {
    const tokens = await this.getContextTokens(conversationId);
    return tokens > 8000; // Approximate context window limit
  }
}
