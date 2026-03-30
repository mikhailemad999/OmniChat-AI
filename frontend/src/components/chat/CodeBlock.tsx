'use client';

import { useState, useEffect } from 'react';
import { CopyButton } from './CopyButton';

interface CodeBlockProps {
  code: string;
  language: string;
}

export function CodeBlock({ code, language }: CodeBlockProps) {
  const [highlighted, setHighlighted] = useState(code);

  useEffect(() => {
    // Import highlight.js dynamically
    import('highlight.js').then((hljs) => {
      try {
        const result = hljs.default.highlight(code, {
          language: language || 'plaintext',
        });
        setHighlighted(result.value);
      } catch {
        // If language not found, use auto-detection
        const result = hljs.default.highlightAuto(code);
        setHighlighted(result.value);
      }
    });
  }, [code, language]);

  return (
    <div className="relative rounded-lg overflow-hidden my-4">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-muted border-b">
        <span className="text-xs font-mono text-muted-foreground">
          {language}
        </span>
        <CopyButton text={code} />
      </div>

      {/* Code */}
      <pre className="p-4 overflow-x-auto bg-muted">
        <code
          className="text-sm font-mono"
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
      </pre>
    </div>
  );
}
