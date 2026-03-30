import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EmbeddingsService } from './embeddings.service';
import { OpenAIEmbeddingProvider } from './providers/openai-embedding.provider';

@Module({
  imports: [ConfigModule],
  providers: [EmbeddingsService, OpenAIEmbeddingProvider],
  exports: [EmbeddingsService],
})
export class EmbeddingsModule {}
