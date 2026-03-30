export interface Conversation {
  id: string;
  userId: string;
  title: string | null;
  model: string;
  systemPrompt: string | null;
  metadata: Record<string, any>;
  isPinned: boolean;
  isArchived: boolean;
  messageCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  metadata: Record<string, any>;
  attachments: Attachment[];
  tokenCount: number | null;
  createdAt: string;
}

export interface Attachment {
  id: string;
  filename: string;
  type: string;
  size: number;
}

export interface ChatRequest {
  message: string;
  attachments?: string[];
  useRag?: boolean;
}

export interface StreamChunk {
  type: 'token' | 'done' | 'error';
  content?: string;
  error?: string;
}

export interface ConversationStats {
  totalConversations: number;
  totalMessages: number;
}

export interface FileUpload {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: string;
}
