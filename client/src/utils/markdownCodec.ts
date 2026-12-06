import { isSafeUrl, sanitizeMarkdown } from '@shared/index';

interface MarkdownParagraph {
  type: 'paragraph';
  text: string;
}
interface MarkdownList {
  type: 'ul' | 'ol';
  items: string[];
}
interface MarkdownCallout {
  type: 'callout';
  variant: 'info' | 'quote';
  text: string;
}

type MarkdownBlock = MarkdownParagraph | MarkdownList | MarkdownCallout;

export function parseMarkdownBlocks(raw: string): MarkdownBlock[] {
  const clean = sanitizeMarkdown(raw);
  if (!clean) return [];

  const lines = clean.split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trimEnd();
    if (!line.trim()) {
      i++;
      continue;
    }

    // Blockquote / Callout
    if (line.trimStart().startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith('>')) {
        quoteLines.push(lines[i].trimStart().replace(/^>\s?/, ''));
        i++;
      }
      const joined = quoteLines.join('\n').trim();
      const infoMatch = joined.match(/^\[!(?:INFO|NOTE|TIP)\]\s*([\s\S]*)$/i);
      if (infoMatch) {
        blocks.push({ type: 'callout', variant: 'info', text: infoMatch[1].trim() });
      } else {
        // Keep text from older warning callouts as an ordinary quote.
        const text = joined.replace(/^\[!WARNING\]\s*/i, '');
        if (text) blocks.push({ type: 'callout', variant: 'quote', text });
      }
      continue;
    }

    // Bullet list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, '').trim());
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trimStart().startsWith('>') &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatPlainInline(text: string): string {
  let out = escapeHtml(text);
  // Bold: **text**
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic: *text*
  out = out.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');
  return out;
}

function inlineMarkdownToHtml(text: string): string {
  const linkRegex = /\[([^\]]+)\]\(((?:[^()\s]+|\([^)]*\))+)\)/g;
  let out = '';
  let lastIdx = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      out += formatPlainInline(text.slice(lastIdx, match.index));
    }
    const label = match[1];
    const url = match[2];
    if (isSafeUrl(url)) {
      out += `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${formatPlainInline(label)}</a>`;
    } else {
      out += formatPlainInline(label);
    }
    lastIdx = linkRegex.lastIndex;
  }

  if (lastIdx < text.length) {
    out += formatPlainInline(text.slice(lastIdx));
  }
  return out;
}

/**
 * Converts stored Markdown into restricted HTML for TipTap editor initialization.
 */
export function markdownToEditorHtml(markdown: string): string {
  const blocks = parseMarkdownBlocks(markdown);
  if (blocks.length === 0) return '<p></p>';

  return blocks
    .map((b) => {
      if (b.type === 'paragraph') {
        return `<p>${inlineMarkdownToHtml(b.text)}</p>`;
      }
      if (b.type === 'ul') {
        return `<ul>${b.items.map((it) => `<li><p>${inlineMarkdownToHtml(it)}</p></li>`).join('')}</ul>`;
      }
      if (b.type === 'ol') {
        return `<ol>${b.items.map((it) => `<li><p>${inlineMarkdownToHtml(it)}</p></li>`).join('')}</ol>`;
      }
      if (b.type === 'callout') {
        const attr =
          b.variant === 'info' ? ' data-callout="info"' : '';
        return `<blockquote${attr}><p>${inlineMarkdownToHtml(b.text)}</p></blockquote>`;
      }
      return '';
    })
    .join('');
}

export interface TipTapNodeLike {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  content?: TipTapNodeLike[];
}

function serializeInlineNodes(nodes: TipTapNodeLike[] = []): string {
  return nodes
    .map((node) => {
      if (node.type === 'hardBreak') return '  \n';
      if (node.type !== 'text') return serializeInlineNodes(node.content);
      let chunk = node.text ?? '';
      const marks = node.marks ?? [];
      const linkMark = marks.find((m) => m.type === 'link');
      const bold = marks.some((m) => m.type === 'bold');
      const italic = marks.some((m) => m.type === 'italic');
      if (bold) chunk = `**${chunk}**`;
      if (italic) chunk = `*${chunk}*`;
      if (linkMark && typeof linkMark.attrs?.href === 'string') {
        chunk = `[${chunk}](${linkMark.attrs.href})`;
      }
      return chunk;
    })
    .join('');
}

/**
 * Serializes TipTap ProseMirror JSON document back into sanitized Markdown.
 */
export function tiptapJsonToMarkdown(doc: TipTapNodeLike): string {
  const blocks = doc.content ?? [];
  const parts: string[] = [];

  for (const node of blocks) {
    if (node.type === 'paragraph') {
      const text = serializeInlineNodes(node.content).trim();
      if (text) parts.push(text);
    } else if (node.type === 'bulletList') {
      const lines = (node.content ?? [])
        .map((li) => `- ${serializeInlineNodes(li.content?.[0]?.content ?? li.content).trim()}`)
        .filter((l) => l !== '- ');
      if (lines.length > 0) parts.push(lines.join('\n'));
    } else if (node.type === 'orderedList') {
      const lines = (node.content ?? [])
        .map(
          (li, idx) =>
            `${idx + 1}. ${serializeInlineNodes(li.content?.[0]?.content ?? li.content).trim()}`,
        )
        .filter((l) => !/^\d+\.\s*$/.test(l));
      if (lines.length > 0) parts.push(lines.join('\n'));
    } else if (node.type === 'blockquote') {
      const inner = (node.content ?? [])
        .map((child) => serializeInlineNodes(child.content).trim())
        .filter(Boolean)
        .join(' ');
      const callout = node.attrs?.callout;
      const prefix = callout === 'info' ? '[!INFO] ' : '';
      if (inner) {
        parts.push(`> ${prefix}${inner}`);
      }
    }
  }

  return sanitizeMarkdown(parts.join('\n\n'));
}
