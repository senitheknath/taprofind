import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Icon } from '@/components/ui/Icon';
import { SourceChip } from '@/components/ui/SourceChip';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import type { ServiceItem } from '@/domain/types';
import { isIsoDateString } from '@/domain/verification';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

export interface ResultCardProps {
  item: ServiceItem;
  onPress?: (item: ServiceItem) => void;
  highlighted?: boolean;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Clean Uber Eats & Apple inspired citizen service card.
 * Supports optional highlighted selection frame (2dp Taprofind blue border).
 */
export const ResultCard = React.memo(function ResultCard({
  item,
  onPress,
  highlighted = false,
}: ResultCardProps) {
  const theme = useTheme();
  const strings = useStrings();
  const reducedMotion = useReducedMotion();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const scale = useSharedValue(1);
  const verifiedLabel = item.verifiedDate
    ? isIsoDateString(item.verifiedDate)
      ? formatString(strings.guide.verifiedDateLabel, { date: item.verifiedDate })
      : item.verifiedDate
    : undefined;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Card style={[styles.card, highlighted && styles.highlightedCard]}>
        <Pressable
          onPress={() => {
            if (!onPress) return;
            haptics.selection();
            onPress(item);
          }}
          onPressIn={() => {
            if (!onPress || reducedMotion) return;
            scale.set(
              withTiming(theme.motion.pressScale, {
                duration: theme.motion.duration.press,
                easing: EASE_OUT,
              }),
            );
          }}
          onPressOut={() => {
            if (reducedMotion) return;
            scale.set(withTiming(1, { duration: theme.motion.duration.fast, easing: EASE_OUT }));
          }}
          accessibilityRole="button"
          accessibilityLabel={`${item.type.toUpperCase()}: ${item.title}, ${item.agency}`}
          style={styles.bodyButton}
        >
          <View style={styles.topRow}>
            <Badge type={item.type} />
            <View style={styles.topRight}>
              {verifiedLabel ? (
                <Text maxFontSizeMultiplier={1.25} style={styles.verifiedDate}>
                  {verifiedLabel}
                </Text>
              ) : null}
              <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
            </View>
          </View>

          <Text style={styles.title}>{item.title}</Text>
          {item.agency ? <Text style={styles.agency}>{item.agency}</Text> : null}
          {item.description ? (
            <Text numberOfLines={3} style={styles.description}>
              {item.description}
            </Text>
          ) : null}
        </Pressable>

        <View style={styles.sourceRow}>
          <SourceChip sourceDomain={item.sourceDomain} sourceUrl={item.sourceUrl} />
        </View>
      </Card>
    </Animated.View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    card: {
      gap: theme.spacing.sm,
    },
    highlightedCard: {
      borderWidth: theme.border.indicator,
      borderColor: theme.colors.actionPrimary,
    },
    bodyButton: {
      minHeight: theme.spacing.tapMin,
      gap: theme.spacing.xs,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: theme.spacing.xxs,
    },
    topRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
    },
    verifiedDate: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      fontVariant: ['tabular-nums'],
    },
    title: {
      ...theme.typography.sectionTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    agency: {
      ...theme.typography.agency,
      color: theme.colors.textLink,
    },
    description: {
      ...theme.typography.footer,
      color: theme.colors.textSecondary,
    },
    sourceRow: {
      borderTopWidth: theme.border.hairline,
      borderTopColor: theme.colors.borderSubtle,
      paddingTop: theme.spacing.sm,
    },
  });
  return styles;
}
