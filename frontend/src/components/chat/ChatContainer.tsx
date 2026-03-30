'use client';

import { useEffect, useRef } from 'react';
import { useChatStore } from '@/store/chatStore';
import { useAuthStore } from '@/store/authStore';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { EmptyChat } from './EmptyChat';
import { TypingIndicator } from './TypingIndicator';
import { ScrollToBottom } from './ScrollToBottom';

export function ChatContainer() {
  const {
    messages,
    isStreaming,
    currentConversation,
    addMessage,
    updateLastMessage,
    setIsStreaming,
  } = useChatStore();
  const { accessToken } = useAuthStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (content: string) => {
    if (!currentConversation || !content.trim()) return;

    // Add user message
    const userMessage = {
      id: Date.now().toString(),
      conversationId: currentConversation.id,
      role: 'user' as const,
      content,
      metadata: {},
      attachments: [],
      tokenCount: null,
      createdAt: new Date().toISOString(),
    };
    addMessage(userMessage);

    setIsStreaming(true);

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/chat/stream/${currentConversation.id}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ message: content }),
        },
      );

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split('\n').filter((line) => line.startsWith('data:'));

          for (const line of lines) {
            try {
              const data = JSON.parse(line.replace('data:', '').trim());
              if (data.type === 'token' && data.content) {
                updateLastMessage(data.content);
              }
            } catch {
              // Skip invalid JSON
            }
          }
        }
      }
    } catch (error) {
      console.error('Streaming error:', error);
    } finally {
      setIsStreaming(false);
    }
  };

  if (!currentConversation) {
    return <EmptyChat />;
  }

  return (
    <div className="flex flex-col h-full relative">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <div className="text-center">
              <h3 className="text-lg font-medium mb-2">Start a conversation</h3>
              <p className="text-sm">Send a message to begin chatting</p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))
        )}
        {isStreaming && <TypingIndicator />}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="border-t bg-background p-4">
        <ChatInput onSend={handleSendMessage} disabled={isStreaming} />
      </div>

      <ScrollToBottom onClick={scrollToBottom} />
    </div>
  );
}
