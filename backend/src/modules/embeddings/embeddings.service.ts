import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OpenAIEmbeddingProvider } from './providers/openai-embedding.provider';

interface DocumentChunk {
  id: string;
  content: string;
  embedding: number[];
  metadata: Record<string, any>;
}

@Injectable()
export class EmbeddingsService {
  private readonly logger = new Logger(EmbeddingsService.name);
  private collection: Map<string, DocumentChunk[]> = new Map();

  constructor(
    private configService: ConfigService,
    private openAIEmbedding: OpenAIEmbeddingProvider,
  ) {}

  async getEmbedding(text: string): Promise<number[]> {
    return this.openAIEmbedding.getEmbedding(text);
  }

  async getEmbeddings(texts: string[]): Promise<number[][]> {
    return this.openAIEmbedding.getEmbeddings(texts);
  }

  async addDocuments(
    userId: string,
    documentId: string,
    chunks: string[],
    embeddings: number[],
    metadata?: Record<string, any>,
  ): Promise<void> {
    try {
      const userDocs = this.collection.get(userId) || [];

      for (let i = 0; i < chunks.length; i++) {
        userDocs.push({
          id: `${documentId}_chunk_${i}`,
          content: chunks[i],
          embedding: Array.isArray(embeddings) ? embeddings : [embeddings],
          metadata: {
            ...metadata,
            documentId,
            chunkIndex: i,
          },
        });
      }

      this.collection.set(userId, userDocs);

      this.logger.log(
        `Added ${chunks.length} chunks for document ${documentId}`,
      );
    } catch (error) {
      this.logger.error('Error adding documents:', error);
      throw error;
    }
  }

  async search(
    queryEmbedding: number[],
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
      const userDocs = this.collection.get(userId) || [];

      if (userDocs.length === 0) {
        return [];
      }

      // Filter by document IDs if specified
      let filteredDocs = userDocs;
      if (filterDocumentIds && filterDocumentIds.length > 0) {
        filteredDocs = userDocs.filter(
          (doc) =>
            filterDocumentIds.includes(doc.metadata.documentId),
        );
      }

      // Calculate cosine similarity
      const results = filteredDocs.map((doc) => ({
        content: doc.content,
        score: this.cosineSimilarity(queryEmbedding, doc.embedding),
        metadata: doc.metadata,
      }));

      // Sort by score and take top K
      return results
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
    } catch (error) {
      this.logger.error('Error searching documents:', error);
      return [];
    }
  }

  async deleteByDocumentId(
    userId: string,
    documentId: string,
  ): Promise<void> {
    try {
      const userDocs = this.collection.get(userId) || [];
      const filtered = userDocs.filter(
        (doc) => doc.metadata.documentId !== documentId,
      );
      this.collection.set(userId, filtered);

      this.logger.log(`Deleted documents for documentId: ${documentId}`);
    } catch (error) {
      this.logger.error('Error deleting documents:', error);
      throw error;
    }
  }

  async deleteAllByUser(userId: string): Promise<void> {
    this.collection.delete(userId);
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    if (a.length !== b.length) return 0;

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;

    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  getDocumentCount(userId: string): number {
    return this.collection.get(userId)?.length || 0;
  }
}
