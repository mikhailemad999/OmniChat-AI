'use client';

import { marked } from 'marked';
import { useEffect, useState } from 'react';
import { CodeBlock } from './CodeBlock';

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const [html, setHtml] = useState('');

  useEffect(() => {
    // Configure marked
    marked.setOptions({
      gfm: true,
      breaks: true,
    });

    // Parse markdown to HTML
    const parsed = marked.parse(content);
    setHtml(typeof parsed === 'string' ? parsed : '');
  }, [content]);

  // Extract code blocks and render them with CodeBlock component
  const renderContent = () => {
    // Simple approach: split by code blocks and render separately
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
    const parts: JSX.Element[] = [];
    let lastIndex = 0;
    let match;

    while ((match = codeBlockRegex.exec(content)) !== null) {
      // Add text before code block
      if (match.index > lastIndex) {
        const textBefore = content.slice(lastIndex, match.index);
        parts.push(
          <span
            key={`text-${lastIndex}`}
            dangerouslySetInnerHTML={{
              __html: marked.parse(textBefore) as string,
            }}
          />,
        );
      }

      // Add code block
      const language = match[1] || 'text';
      const code = match[2].trim();
      parts.push(
        <CodeBlock key={`code-${match.index}`} code={code} language={language} />,
      );

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < content.length) {
      const textAfter = content.slice(lastIndex);
      parts.push(
        <span
          key={`text-${lastIndex}`}
          dangerouslySetInnerHTML={{
            __html: marked.parse(textAfter) as string,
          }}
        />,
      );
    }

    return parts.length > 0 ? parts : (
      <span dangerouslySetInnerHTML={{ __html: html }} />
    );
  };

  return <div className="markdown-content">{renderContent()}</div>;
}
