import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OpenAIProvider } from './providers/openai/openai.provider';
import { OllamaProvider } from './providers/ollama/ollama.provider';
import { Message, ChatOptions } from './providers/interfaces/llm-provider.interface';

@Injectable()
export class AIService {
  private readonly logger = new Logger(AIService.name);

  constructor(
    private configService: ConfigService,
    private openAIProvider: OpenAIProvider,
    private ollamaProvider: OllamaProvider,
  ) {}

  async *streamChat(
    messages: Message[],
    options?: ChatOptions,
  ): AsyncGenerator<string> {
    const provider = this.getProvider(options?.model);

    this.logger.log(
      `Streaming chat with model: ${options?.model || 'default'}`,
    );

    for await (const chunk of provider.streamChat(messages, options)) {
      yield chunk;
    }
  }

  async chat(messages: Message[], options?: ChatOptions): Promise<string> {
    const provider = this.getProvider(options?.model);

    this.logger.log(`Chat with model: ${options?.model || 'default'}`);

    return provider.chat(messages, options);
  }

  async getEmbedding(text: string): Promise<number[]> {
    return this.openAIProvider.getEmbedding(text);
  }

  async getEmbeddings(texts: string[]): Promise<number[][]> {
    return Promise.all(texts.map((text) => this.getEmbedding(text)));
  }

  private getProvider(model?: string) {
    const ollamaEnabled = this.configService.get('ollama.enabled');
    const ollamaModels = ['llama2', 'mistral', 'codellama'];

    if (ollamaEnabled && model && ollamaModels.includes(model)) {
      return this.ollamaProvider;
    }

    return this.openAIProvider;
  }

  async estimateTokens(text: string): Promise<number> {
    // Rough estimation: ~4 characters per token for English
    return Math.ceil(text.length / 4);
  }

  async countTokens(messages: Message[]): Promise<number> {
    let total = 0;
    for (const message of messages) {
      total += await this.estimateTokens(message.content);
    }
    return total;
  }
}
