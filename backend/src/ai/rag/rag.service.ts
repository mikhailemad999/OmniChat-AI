import { Injectable, Logger } from '@nestjs/common';
import { RetrieverService } from './retriever.service';
import { PromptBuilder } from './prompt-builder';
import { Message } from '../providers/interfaces/llm-provider.interface';

@Injectable()
export class RAGService {
  private readonly logger = new Logger(RAGService.name);

  constructor(
    private retrieverService: RetrieverService,
    private promptBuilder: PromptBuilder,
  ) {}

  async buildContext(
    query: string,
    userId: string,
    conversationId: string,
    options?: {
      topK?: number;
      includeMetadata?: boolean;
      filterDocumentIds?: string[];
    },
  ): Promise<string | null> {
    try {
      this.logger.debug(`Building RAG context for query: ${query.substring(0, 50)}...`);

      // Retrieve relevant documents
      const documents = await this.retrieverService.retrieve(
        query,
        userId,
        options?.topK || 5,
        options?.filterDocumentIds,
      );

      if (documents.length === 0) {
        this.logger.debug('No relevant documents found');
        return null;
      }

      // Build context from retrieved documents
      const context = this.promptBuilder.buildRetrievalContext(
        documents,
        options?.includeMetadata,
      );

      this.logger.debug(
        `Built context with ${documents.length} documents`,
      );

      return context;
    } catch (error) {
      this.logger.error('RAG context building error:', error);
      return null;
    }
  }

  async buildMessagesWithContext(
    systemPrompt: string,
    userMessage: string,
    chatHistory: Message[],
    userId: string,
    conversationId: string,
  ): Promise<Message[]> {
    const messages: Message[] = [];

    // Add system prompt
    if (systemPrompt) {
      messages.push({
        role: 'system',
        content: systemPrompt,
      });
    }

    // Try to get RAG context
    const ragContext = await this.buildContext(
      userMessage,
      userId,
      conversationId,
    );

    // Add RAG context if available
    if (ragContext) {
      messages.push({
        role: 'system',
        content: `Use the following context to help answer the user's question:\n\n${ragContext}`,
      });
    }

    // Add chat history (last 10 messages for context)
    const recentHistory = chatHistory.slice(-10);
    messages.push(...recentHistory);

    // Add current user message
    messages.push({
      role: 'user',
      content: userMessage,
    });

    return messages;
  }

  async addDocument(
    userId: string,
    documentId: string,
    content: string,
    metadata?: Record<string, any>,
  ): Promise<void> {
    await this.retrieverService.addDocument(
      userId,
      documentId,
      content,
      metadata,
    );
  }

  async deleteDocumentsByDocumentId(
    userId: string,
    documentId: string,
  ): Promise<void> {
    await this.retrieverService.deleteDocumentsByDocumentId(
      userId,
      documentId,
    );
  }

  async searchDocuments(
    query: string,
    userId: string,
    topK?: number,
  ): Promise<
    Array<{
      content: string;
      score: number;
      metadata?: Record<string, any>;
    }>
  > {
    return this.retrieverService.retrieve(query, userId, topK || 5);
  }
}
