import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService {
  constructor(private readonly redis: Redis) {}

  // Basic operations
  async get(key: string): Promise<string | null> {
    return this.redis.get(key);
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (ttl) {
      await this.redis.set(key, value, 'EX', ttl);
    } else {
      await this.redis.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.redis.exists(key);
    return result === 1;
  }

  // JSON operations
  async getJSON<T>(key: string): Promise<T | null> {
    const data = await this.redis.get(key);
    return data ? JSON.parse(data) : null;
  }

  async setJSON<T>(key: string, value: T, ttl?: number): Promise<void> {
    const json = JSON.stringify(value);
    await this.set(key, json, ttl);
  }

  // List operations
  async lpush(key: string, ...values: string[]): Promise<void> {
    await this.redis.lpush(key, ...values);
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    return this.redis.lrange(key, start, stop);
  }

  async ltrim(key: string, start: number, stop: number): Promise<void> {
    await this.redis.ltrim(key, start, stop);
  }

  // Set operations
  async sadd(key: string, ...members: string[]): Promise<void> {
    await this.redis.sadd(key, ...members);
  }

  async smembers(key: string): Promise<string[]> {
    return this.redis.smembers(key);
  }

  async srem(key: string, ...members: string[]): Promise<void> {
    await this.redis.srem(key, ...members);
  }

  // Increment
  async incr(key: string): Promise<number> {
    return this.redis.incr(key);
  }

  async incrby(key: string, increment: number): Promise<number> {
    return this.redis.incrby(key, increment);
  }

  // Expiration
  async expire(key: string, seconds: number): Promise<void> {
    await this.redis.expire(key, seconds);
  }

  async ttl(key: string): Promise<number> {
    return this.redis.ttl(key);
  }

  // Pattern matching
  async keys(pattern: string): Promise<string[]> {
    return this.redis.keys(pattern);
  }

  async scan(
    cursor: number,
    pattern?: string,
    count?: number,
  ): Promise<[string, string[]]> {
    const args: string[] = [cursor.toString()];
    if (pattern) args.push('MATCH', pattern);
    if (count) args.push('COUNT', count.toString());
    return this.redis.scan(cursor, ...(args.slice(1) as any));
  }

  // Chat context operations
  async addToContext(conversationId: string, messages: any[], maxMessages = 20): Promise<void> {
    const key = `chat:context:${conversationId}`;
    const existing = await this.getJSON<any[]>(key) || [];

    const combined = [...existing, ...messages];
    const trimmed = combined.slice(-maxMessages);

    await this.setJSON(key, trimmed, 3600); // 1 hour TTL
  }

  async getContext(conversationId: string): Promise<any[]> {
    const key = `chat:context:${conversationId}`;
    return (await this.getJSON<any[]>(key)) || [];
  }

  async clearContext(conversationId: string): Promise<void> {
    const key = `chat:context:${conversationId}`;
    await this.del(key);
  }

  // Rate limiting
  async checkRateLimit(
    userId: string,
    windowMs: number,
    maxRequests: number,
  ): Promise<{ allowed: boolean; remaining: number }> {
    const key = `ratelimit:${userId}`;
    const current = await this.incr(key);

    if (current === 1) {
      await this.expire(key, Math.ceil(windowMs / 1000));
    }

    return {
      allowed: current <= maxRequests,
      remaining: Math.max(0, maxRequests - current),
    };
  }

  // Session operations
  async setSession(userId: string, sessionData: any, ttl: number): Promise<void> {
    const key = `session:${userId}`;
    await this.setJSON(key, sessionData, ttl);
  }

  async getSession(userId: string): Promise<any> {
    const key = `session:${userId}`;
    return this.getJSON(key);
  }

  async deleteSession(userId: string): Promise<void> {
    const key = `session:${userId}`;
    await this.del(key);
  }

  // Cleanup
  async flushAll(): Promise<void> {
    await this.redis.flushall();
  }

  getClient(): Redis {
    return this.redis;
  }
}
