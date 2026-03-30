import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

@Injectable()
export class OpenAIEmbeddingProvider {
  private readonly logger = new Logger(OpenAIEmbeddingProvider.name);
  private client: OpenAI;
  private model: string;

  constructor(private configService: ConfigService) {
    this.client = new OpenAI({
      apiKey: this.configService.get('openai.apiKey'),
    });
    this.model =
      this.configService.get('openai.embeddingModel') ||
      'text-embedding-3-small';
  }

  async getEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.client.embeddings.create({
        model: this.model,
        input: text.substring(0, 8000), // Limit text length
      });

      return response.data[0].embedding;
    } catch (error) {
      this.logger.error('Embedding error:', error);
      throw error;
    }
  }

  async getEmbeddings(texts: string[]): Promise<number[][]> {
    try {
      // Process in batches
      const batchSize = 100;
      const embeddings: number[][] = [];

      for (let i = 0; i < texts.length; i += batchSize) {
        const batch = texts
          .slice(i, i + batchSize)
          .map((t) => t.substring(0, 8000));

        const response = await this.client.embeddings.create({
          model: this.model,
          input: batch,
        });

        embeddings.push(...response.data.map((d) => d.embedding));

        // Rate limiting pause
        if (i + batchSize < texts.length) {
          await new Promise((resolve) => setTimeout(resolve, 100));
        }
      }

      return embeddings;
    } catch (error) {
      this.logger.error('Batch embedding error:', error);
      throw error;
    }
  }
}
