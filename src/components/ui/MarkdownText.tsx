import React, { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useTheme, type Theme } from '@/theme/useTheme';
import { safeOpenUrl } from '@/utils/safeOpenUrl';
import { usePageStyles } from './Screen';

/**
 * Renders safe plain text and official HTTPS links styled in Taprofind blue. Raw HTML is never interpreted.
 */
export function MarkdownText({ children }: { children: string }) {
  const pageStyles = usePageStyles();
  const theme = useTheme();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const parts = children.split(/(\[[^\]]+\]\(https:\/\/[^\s)]+\))/g);

  return (
    <Text style={pageStyles.text}>
      {parts.map((part, index) => {
        const match = /^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/.exec(part);
        if (match?.[1] && match[2]) {
          const url = match[2];
          return (
            <Text
              key={index}
              accessibilityRole="link"
              style={styles.link}
              onPress={() => {
                void safeOpenUrl(url);
              }}
            >
              {match[1]}
            </Text>
          );
        }
        return (
          <Text key={index}>
            {part.replace(/\*\*(.*?)\*\*/g, '$1').replace(/^[-*] /gm, '• ')}
          </Text>
        );
      })}
    </Text>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    link: {
      color: theme.colors.textLink,
      fontFamily: theme.fontFamilies.headingSemiBold,
      textDecorationLine: 'underline',
    },
  });
  return styles;
}
