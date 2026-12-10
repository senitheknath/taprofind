import React from 'react';
import { useStrings } from '@/content/useStrings';
import { useTheme } from '@/theme/useTheme';
import { safeOpenUrl } from '@/utils/safeOpenUrl';

const TOKEN_PATTERN = /(\[[^\]]+\]\(https:\/\/[^\s)]+\)|\*\*[^*]+\*\*)/g;

/**
 * Renders safe plain text, bold emphasis, and official HTTPS links styled in Taprofind blue.
 * Raw HTML is never interpreted.
 */
export function MarkdownText({ children }: { children: string }) {
  const t = useStrings();
  const theme = useTheme();
  const parts = children.split(TOKEN_PATTERN);

  return (
    <span
      className="whitespace-pre-line"
      style={{ ...theme.typography.body, color: theme.colors.textPrimary }}
    >
      {parts.map((part, index) => {
        const linkMatch = /^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/.exec(part);
        if (linkMatch?.[1] && linkMatch[2]) {
          const url = linkMatch[2];
          return (
            <button
              key={index}
              type="button"
              role="link"
              className="inline cursor-pointer font-semibold underline"
              style={{ color: theme.colors.textLink }}
              onClick={() => {
                void safeOpenUrl(url).then((opened) => {
                  if (!opened && typeof window !== 'undefined') {
                    window.alert(t.data.linkUnavailable);
                  }
                });
              }}
            >
              {linkMatch[1]}
            </button>
          );
        }
        const boldMatch = /^\*\*([^*]+)\*\*$/.exec(part);
        if (boldMatch?.[1]) {
          return (
            <strong key={index} className="font-semibold">
              {boldMatch[1]}
            </strong>
          );
        }
        return <React.Fragment key={index}>{part.replace(/^[-*] /gm, '• ')}</React.Fragment>;
      })}
    </span>
  );
}
