import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import {
  LLMProvider,
  Message,
  ChatOptions,
} from '../interfaces/llm-provider.interface';

@Injectable()
export class OpenAIProvider implements LLMProvider {
  private readonly logger = new Logger(OpenAIProvider.name);
  private client: OpenAI;

  constructor(private configService: ConfigService) {
    this.client = new OpenAI({
      apiKey: this.configService.get('openai.apiKey'),
    });
  }

  async *streamChat(
    messages: Message[],
    options?: ChatOptions,
  ): AsyncGenerator<string> {
    try {
      const model = options?.model || this.configService.get('openai.model');
      const temperature =
        options?.temperature ?? this.configService.get('openai.temperature');
      const maxTokens =
        options?.maxTokens ?? this.configService.get('openai.maxTokens');

      this.logger.debug(`Streaming with model: ${model}`);

      const stream = await this.client.chat.completions.create({
        model,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
          ...(m.name && { name: m.name }),
          ...(m.toolCalls && { tool_calls: m.toolCalls }),
          ...(m.toolCallId && { tool_call_id: m.toolCallId }),
        })),
        temperature,
        max_tokens: maxTokens,
        stream: true,
        ...(options?.tools && { tools: options.tools }),
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          yield content;
        }

        // Handle tool calls
        const toolCalls = chunk.choices[0]?.delta?.tool_calls;
        if (toolCalls) {
          // Handle tool calls in streaming (simplified)
          for (const toolCall of toolCalls) {
            if (toolCall.function?.arguments) {
              // Tool call argument chunk
              yield JSON.stringify({
                type: 'tool_call',
                id: toolCall.id,
                function: toolCall.function,
              });
            }
          }
        }
      }
    } catch (error) {
      this.logger.error('OpenAI streaming error:', error);
      throw error;
    }
  }

  async chat(messages: Message[], options?: ChatOptions): Promise<string> {
    try {
      const model = options?.model || this.configService.get('openai.model');
      const temperature =
        options?.temperature ?? this.configService.get('openai.temperature');
      const maxTokens =
        options?.maxTokens ?? this.configService.get('openai.maxTokens');

      this.logger.debug(`Chat with model: ${model}`);

      const response = await this.client.chat.completions.create({
        model,
        messages: messages.map((m) => ({
          role: m.role,
          content: m.content,
          ...(m.name && { name: m.name }),
          ...(m.toolCalls && { tool_calls: m.toolCalls }),
          ...(m.toolCallId && { tool_call_id: m.toolCallId }),
        })),
        temperature,
        max_tokens: maxTokens,
        ...(options?.tools && { tools: options.tools }),
      });

      const message = response.choices[0]?.message;

      if (message?.tool_calls) {
        // Return tool calls as JSON string
        return JSON.stringify({
          content: message.content,
          toolCalls: message.tool_calls,
        });
      }

      return message?.content || '';
    } catch (error) {
      this.logger.error('OpenAI chat error:', error);
      throw error;
    }
  }

  async getEmbedding(text: string): Promise<number[]> {
    try {
      const model =
        this.configService.get('openai.embeddingModel') ||
        'text-embedding-3-small';

      const response = await this.client.embeddings.create({
        model,
        input: text,
      });

      return response.data[0].embedding;
    } catch (error) {
      this.logger.error('OpenAI embedding error:', error);
      throw error;
    }
  }

  async getEmbeddings(texts: string[]): Promise<number[][]> {
    try {
      const model =
        this.configService.get('openai.embeddingModel') ||
        'text-embedding-3-small';

      // Process in batches to avoid rate limits
      const batchSize = 100;
      const embeddings: number[][] = [];

      for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts.slice(i, i + batchSize);
        const response = await this.client.embeddings.create({
          model,
          input: batch,
        });

        embeddings.push(...response.data.map((d) => d.embedding));

        if (i + batchSize < texts.length) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      }

      return embeddings;
    } catch (error) {
      this.logger.error('OpenAI batch embedding error:', error);
      throw error;
    }
  }
}
