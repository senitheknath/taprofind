import React, { useMemo } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';
import { useStrings } from '@/content/useStrings';
import { useTheme, type Theme } from '@/theme/useTheme';
import { safeOpenUrl } from '@/utils/safeOpenUrl';

const TOKEN_PATTERN = /(\[[^\]]+\]\(https:\/\/[^\s)]+\)|\*\*[^*]+\*\*)/g;

/**
 * Renders safe plain text, bold emphasis, and official HTTPS links styled in Taprofind blue.
 * Raw HTML is never interpreted.
 */
export function MarkdownText({ children }: { children: string }) {
  const t = useStrings();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const parts = children.split(TOKEN_PATTERN);

  return (
    <Text style={styles.text}>
      {parts.map((part, index) => {
        const linkMatch = /^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/.exec(part);
        if (linkMatch?.[1] && linkMatch[2]) {
          const url = linkMatch[2];
          return (
            <Text
              key={index}
              accessibilityRole="link"
              style={styles.link}
              onPress={() => {
                void safeOpenUrl(url).then((opened) => {
                  if (!opened) Alert.alert(t.data.linkUnavailable);
                });
              }}
            >
              {linkMatch[1]}
            </Text>
          );
        }
        const boldMatch = /^\*\*([^*]+)\*\*$/.exec(part);
        if (boldMatch?.[1]) {
          return (
            <Text key={index} style={styles.bold}>
              {boldMatch[1]}
            </Text>
          );
        }
        return (
          <Text key={index}>
            {part.replace(/^[-*] /gm, '• ')}
          </Text>
        );
      })}
    </Text>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    text: {
      ...theme.typography.body,
      color: theme.colors.textPrimary,
    },
    link: {
      color: theme.colors.textLink,
      fontFamily: theme.fontFamilies.headingSemiBold,
      textDecorationLine: 'underline',
    },
    bold: {
      fontFamily: theme.fontFamilies.bodyBold,
    },
  });
  return styles;
}
