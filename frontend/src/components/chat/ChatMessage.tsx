'use client';

import { Message } from '@/types/chat';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import { MarkdownRenderer } from './MarkdownRenderer';
import { CopyButton } from './CopyButton';

interface ChatMessageProps {
  message: Message;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const { user } = useAuthStore();
  const isUser = message.role === 'user';

  return (
    <div
      className={cn(
        'flex w-full message-enter',
        isUser ? 'justify-end' : 'justify-start',
      )}
    >
      <div
        className={cn(
          'flex gap-3 max-w-[85%]',
          isUser ? 'flex-row-reverse' : 'flex-row',
        )}
      >
        {/* Avatar */}
        <div
          className={cn(
            'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium',
            isUser
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground',
          )}
        >
          {isUser ? user?.name?.[0]?.toUpperCase() || 'U' : 'AI'}
        </div>

        {/* Message Content */}
        <div className="flex flex-col gap-1">
          <div
            className={cn(
              'rounded-2xl px-4 py-3',
              isUser
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-foreground',
            )}
          >
            {isUser ? (
              <p className="whitespace-pre-wrap">{message.content}</p>
            ) : (
              <MarkdownRenderer content={message.content} />
            )}
          </div>

          {/* Actions */}
          <div
            className={cn(
              'flex items-center gap-2 opacity-0 hover:opacity-100 transition-opacity',
              isUser ? 'justify-end' : 'justify-start',
            )}
          >
            <CopyButton text={message.content} />
            <span className="text-xs text-muted-foreground">
              {new Date(message.createdAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
