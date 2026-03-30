'use client';

import { Button } from '@/components/ui/button';
import { ChevronDown } from 'lucide-react';

interface ScrollToBottomProps {
  onClick: () => void;
}

export function ScrollToBottom({ onClick }: ScrollToBottomProps) {
  return (
    <div className="absolute bottom-24 right-4">
      <Button
        variant="outline"
        size="icon"
        onClick={onClick}
        className="rounded-full shadow-lg"
      >
        <ChevronDown className="h-4 w-4" />
      </Button>
    </div>
  );
}
