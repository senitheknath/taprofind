import React from 'react';
import { Info } from 'lucide-react';
import { isSafeUrl } from '@shared/index';
import { parseMarkdownBlocks } from './markdownCodec';

function renderInline(text: string): React.ReactNode[] {
  // Tokenize links [label](url), bold **text**, italic *text*
  const tokens: React.ReactNode[] = [];
  const regex = /(\[([^\]]+)\]\(((?:[^()\s]+|\([^)]*\))+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }

    if (match[2] && match[3]) {
      const label = match[2];
      const href = match[3];
      if (isSafeUrl(href)) {
        tokens.push(
          <a
            key={key++}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
          >
            {label}
          </a>,
        );
      } else {
        tokens.push(label);
      }
    } else if (match[4]) {
      tokens.push(<strong key={key++}>{match[4]}</strong>);
    } else if (match[5]) {
      tokens.push(<em key={key++}>{match[5]}</em>);
    }
    lastIdx = regex.lastIndex;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
}

export function MarkdownView({
  markdown,
  className = '',
}: {
  markdown: string;
  className?: string;
}) {
  const blocks = parseMarkdownBlocks(markdown);
  if (blocks.length === 0) return null;

  return (
    <div className={`prose-citizen ${className}`}>
      {blocks.map((block, idx) => {
        if (block.type === 'paragraph') {
          return <p key={idx}>{renderInline(block.text)}</p>;
        }
        if (block.type === 'ul') {
          return (
            <ul key={idx}>
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={idx}>
              {block.items.map((item, j) => (
                <li key={j}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }
        if (block.type === 'callout') {
          if (block.variant === 'info') {
            return (
              <blockquote key={idx} data-callout="info" className="flex items-start gap-2">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-action-text)]"
                  strokeWidth={1.8}
                />
                <div>{renderInline(block.text)}</div>
              </blockquote>
            );
          }
          return <blockquote key={idx}>{renderInline(block.text)}</blockquote>;
        }
        return null;
      })}
    </div>
  );
}
