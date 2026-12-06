import { describe, expect, it } from 'vitest';
import {
  markdownToEditorHtml,
  parseMarkdownBlocks,
  tiptapJsonToMarkdown,
} from '../utils/markdownCodec';

describe('markdownCodec', () => {
  it('preserves legacy warning text as a plain quote', () => {
    const md = [
      'Visit the **Divisional Secretariat** with *two photos*.',
      '',
      '- Original NIC',
      '- Birth certificate',
      '',
      '> [!WARNING] Do not pay unofficial agents.',
    ].join('\n');

    const blocks = parseMarkdownBlocks(md);
    expect(blocks).toHaveLength(3);
    expect(blocks[0]).toEqual({
      type: 'paragraph',
      text: 'Visit the **Divisional Secretariat** with *two photos*.',
    });
    expect(blocks[1]).toEqual({
      type: 'ul',
      items: ['Original NIC', 'Birth certificate'],
    });
    expect(blocks[2]).toEqual({
      type: 'callout',
      variant: 'quote',
      text: 'Do not pay unofficial agents.',
    });

    const html = markdownToEditorHtml(md);
    expect(html).toContain('<strong>Divisional Secretariat</strong>');
    expect(html).toContain('<blockquote><p>Do not pay unofficial agents.</p></blockquote>');
    expect(html).not.toContain('[!WARNING]');
  });

  it('serializes TipTap JSON back into sanitized Markdown without raw HTML', () => {
    const md = tiptapJsonToMarkdown({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Open ' },
            {
              type: 'text',
              text: 'portal',
              marks: [{ type: 'link', attrs: { href: 'https://example.org' } }],
            },
          ],
        },
        {
          type: 'blockquote',
          attrs: { callout: 'info' },
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Bring photocopies.' }],
            },
          ],
        },
      ],
    });

    expect(md).toBe('Open [portal](https://example.org)\n\n> [!INFO] Bring photocopies.');
  });

  it('preserves query parameters with & without double-escaping hrefs', () => {
    const md = 'Fill [the form](https://gov.lk/form?service=nic&lang=si) & bring **ID**.';
    const html = markdownToEditorHtml(md);
    expect(html).toContain('href="https://gov.lk/form?service=nic&amp;lang=si"');
    expect(html).not.toContain('&amp;amp;');
    expect(html).toContain('&amp; bring <strong>ID</strong>.');
  });
});
