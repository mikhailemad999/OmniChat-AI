import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmbeddingsService } from '../../modules/embeddings/embeddings.service';

@Injectable()
export class RetrieverService {
  private readonly logger = new Logger(RetrieverService.name);

  constructor(
    private configService: ConfigService,
    private embeddingsService: EmbeddingsService,
  ) {}

  async retrieve(
    query: string,
    userId: string,
    topK: number = 5,
    filterDocumentIds?: string[],
  ): Promise<
    Array<{
      content: string;
      score: number;
      metadata?: Record<string, any>;
    }>
  > {
    try {
      // Get query embedding
      const queryEmbedding = await this.embeddingsService.getEmbedding(query);

      // Search in vector store
      const results = await this.embeddingsService.search(
        queryEmbedding,
        userId,
        topK,
        filterDocumentIds,
      );

      this.logger.debug(
        `Retrieved ${results.length} documents for query`,
      );

      return results;
    } catch (error) {
      this.logger.error('Retrieval error:', error);
      return [];
    }
  }

  async addDocument(
    userId: string,
    documentId: string,
    content: string,
    metadata?: Record<string, any>,
  ): Promise<void> {
    try {
      // Chunk the document
      const chunks = this.chunkText(content, 500, 50);

      // Generate embeddings for each chunk
      const embeddings = await Promise.all(
        chunks.map((chunk) => this.embeddingsService.getEmbedding(chunk)),
      );

      // Store in vector store
      await this.embeddingsService.addDocuments(
        userId,
        documentId,
        chunks,
        embeddings,
        metadata,
      );

      this.logger.log(
        `Added document ${documentId} with ${chunks.length} chunks`,
      );
    } catch (error) {
      this.logger.error('Document addition error:', error);
      throw error;
    }
  }

  async deleteDocumentsByDocumentId(
    userId: string,
    documentId: string,
  ): Promise<void> {
    await this.embeddingsService.deleteByDocumentId(userId, documentId);
  }

  private chunkText(
    text: string,
    chunkSize: number,
    overlap: number,
  ): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      let end = start + chunkSize;

      // Try to break at sentence boundary
      if (end < text.length) {
        const sentenceEnd = text.lastIndexOf('.', end);
        if (sentenceEnd > start && sentenceEnd < end) {
          end = sentenceEnd + 1;
        } else {
          // Try word boundary
          const wordEnd = text.lastIndexOf(' ', end);
          if (wordEnd > start && wordEnd < end) {
            end = wordEnd;
          }
        }
      }

      chunks.push(text.slice(start, end).trim());
      start = end - overlap;
    }

    return chunks.filter((chunk) => chunk.length > 0);
  }
}
