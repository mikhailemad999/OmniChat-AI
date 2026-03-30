import { Injectable } from '@nestjs/common';
import { Message } from '../providers/interfaces/llm-provider.interface';

@Injectable()
export class PromptBuilder {
  buildRetrievalContext(
    documents: Array<{
      content: string;
      score: number;
      metadata?: Record<string, any>;
    }>,
    includeMetadata: boolean = false,
  ): string {
    const contextParts: string[] = [];

    for (let i = 0; i < documents.length; i++) {
      const doc = documents[i];
      let part = `[Document ${i + 1}]`;

      if (includeMetadata && doc.metadata?.filename) {
        part += ` (from: ${doc.metadata.filename})`;
      }

      part += `\n${doc.content}`;

      if (doc.score) {
        part += `\nRelevance: ${(doc.score * 100).toFixed(1)}%`;
      }

      contextParts.push(part);
    }

    return contextParts.join('\n\n---\n\n');
  }

  buildSystemPrompt(options?: {
    basePrompt?: string;
    ragContext?: string;
    toolsContext?: string;
    conversationContext?: string;
  }): string {
    const parts: string[] = [];

    if (options?.basePrompt) {
      parts.push(options.basePrompt);
    }

    if (options?.ragContext) {
      parts.push(
        `\n## Retrieved Context\n\nUse the following information to help answer:\n\n${options.ragContext}`,
      );
    }

    if (options?.toolsContext) {
      parts.push(
        `\n## Available Tools\n\n${options.toolsContext}`,
      );
    }

    if (options?.conversationContext) {
      parts.push(
        `\n## Conversation Context\n\n${options.conversationContext}`,
      );
    }

    return parts.join('\n');
  }

  buildMessages(
    systemPrompt: string,
    chatHistory: Message[],
    currentMessage: string,
    options?: {
      maxHistoryTokens?: number;
      includeSystemPrompt?: boolean;
    },
  ): Message[] {
    const messages: Message[] = [];

    // Add system prompt
    if (options?.includeSystemPrompt !== false && systemPrompt) {
      messages.push({
        role: 'system',
        content: systemPrompt,
      });
    }

    // Add chat history
    if (options?.maxHistoryTokens) {
      const truncated = this.truncateHistory(
        chatHistory,
        options.maxHistoryTokens,
      );
      messages.push(...truncated);
    } else {
      messages.push(...chatHistory);
    }

    // Add current message
    messages.push({
      role: 'user',
      content: currentMessage,
    });

    return messages;
  }

  private truncateHistory(
    messages: Message[],
    maxTokens: number,
  ): Message[] {
    const estimated: Message[] = [];
    let tokenCount = 0;

    for (let i = messages.length - 1; i >= 0; i--) {
      const msg = messages[i];
      const estimatedTokens = Math.ceil(msg.content.length / 4);

      if (tokenCount + estimatedTokens > maxTokens) {
        break;
      }

      estimated.unshift(msg);
      tokenCount += estimatedTokens;
    }

    return estimated;
  }

  formatToolResult(toolName: string, result: any): string {
    return `\`\`\`json\n${JSON.stringify(result, null, 2)}\n\`\`\``;
  }
}
