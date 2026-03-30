import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AIService } from './ai.service';
import { OpenAIProvider } from './providers/openai/openai.provider';
import { OllamaProvider } from './providers/ollama/ollama.provider';
import { ToolRegistry } from './tools/tool-registry';
import { RAGService } from './rag/rag.service';
import { RetrieverService } from './rag/retriever.service';
import { PromptBuilder } from './rag/prompt-builder';
import { ContextManager } from './context/context-manager';
import { RedisModule } from '../redis/redis.module';
import { EmbeddingsModule } from '../modules/embeddings/embeddings.module';

@Global()
@Module({
  imports: [ConfigModule, RedisModule, EmbeddingsModule],
  providers: [
    AIService,
    OpenAIProvider,
    OllamaProvider,
    ToolRegistry,
    RAGService,
    RetrieverService,
    PromptBuilder,
    ContextManager,
  ],
  exports: [
    AIService,
    OpenAIProvider,
    OllamaProvider,
    ToolRegistry,
    RAGService,
    RetrieverService,
    PromptBuilder,
    ContextManager,
  ],
})
export class AIModule {}
