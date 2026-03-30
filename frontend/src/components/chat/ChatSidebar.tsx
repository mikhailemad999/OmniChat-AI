'use client';

import { useEffect, useState } from 'react';
import { useChatStore } from '@/store/chatStore';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, MessageSquare, Pin, Trash2, Archive } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDate } from '@/lib/utils';

export function ChatSidebar() {
  const {
    conversations,
    currentConversation,
    isSidebarOpen,
    setConversations,
    setCurrentConversation,
    addConversation,
    removeConversation,
  } = useChatStore();
  const { accessToken } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/conversations`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      if (response.ok) {
        const data = await response.json();
        setConversations(data.data);
      }
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const createConversation = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/conversations`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ title: 'New Chat' }),
        },
      );
      if (response.ok) {
        const data = await response.json();
        addConversation(data);
        setCurrentConversation(data);
      }
    } catch (error) {
      console.error('Failed to create conversation:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/conversations/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      removeConversation(id);
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  };

  if (!isSidebarOpen) return null;

  return (
    <div className="w-64 border-r bg-background flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b">
        <Button
          onClick={createConversation}
          disabled={isLoading}
          className="w-full"
        >
          <Plus className="h-4 w-4 mr-2" />
          New Chat
        </Button>
      </div>

      {/* Conversations List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-1">
          {conversations.map((conv) => (
            <div
              key={conv.id}
              onClick={() => setCurrentConversation(conv)}
              className={cn(
                'group flex items-center gap-2 p-2 rounded-lg cursor-pointer transition-colors',
                currentConversation?.id === conv.id
                  ? 'bg-accent'
                  : 'hover:bg-accent/50',
              )}
            >
              <MessageSquare className="h-4 w-4 flex-shrink-0 text-muted-foreground" />

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">
                  {conv.title || 'Untitled'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(conv.updatedAt)}
                </p>
              </div>

              {conv.isPinned && (
                <Pin className="h-3 w-3 text-muted-foreground" />
              )}

              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 opacity-0 group-hover:opacity-100"
                onClick={(e) => deleteConversation(conv.id, e)}
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            </div>
          ))}

          {conversations.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <p className="text-sm">No conversations yet</p>
              <p className="text-xs">Start a new chat to begin</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
