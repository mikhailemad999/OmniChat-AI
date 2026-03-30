'use client';

import { useChatStore } from '@/store/chatStore';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Plus, Sparkles, Code, FileText, Lightbulb } from 'lucide-react';

export function EmptyChat() {
  const { addConversation, setCurrentConversation } = useChatStore();
  const { accessToken } = useAuthStore();

  const createConversation = async () => {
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
    }
  };

  const suggestions = [
    {
      icon: Code,
      title: 'Write code',
      description: 'Help me write a function to sort an array',
    },
    {
      icon: FileText,
      title: 'Summarize text',
      description: 'Summarize the following article for me',
    },
    {
      icon: Lightbulb,
      title: 'Brainstorm ideas',
      description: 'Help me brainstorm ideas for my project',
    },
    {
      icon: Sparkles,
      title: 'Creative writing',
      description: 'Write a short story about a robot',
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center h-full p-8">
      <div className="max-w-2xl text-center">
        <h1 className="text-4xl font-bold mb-4">Welcome to OmniChat AI</h1>
        <p className="text-muted-foreground mb-8">
          Start a conversation to get help with coding, writing, analysis, and
          more.
        </p>

        <Button onClick={createConversation} size="lg" className="mb-8">
          <Plus className="h-5 w-5 mr-2" />
          Start New Chat
        </Button>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={createConversation}
              className="flex items-start gap-3 p-4 rounded-lg border bg-card hover:bg-accent transition-colors text-left"
            >
              <suggestion.icon className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium">{suggestion.title}</p>
                <p className="text-sm text-muted-foreground">
                  {suggestion.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
