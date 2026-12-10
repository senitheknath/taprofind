import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui/Icon';
import { formatString } from '@/content/format';
import { useStrings } from '@/content/useStrings';
import { isIsoDateString } from '@/domain/verification';
import type { LocalizedContact } from '@/hooks/useContacts';
import { useTheme, type Theme } from '@/theme/useTheme';
import { isCallableNumber } from '@/utils/callNumber';
import { haptics } from '@/utils/haptics';

export interface OfficeCardProps {
  office: LocalizedContact;
  hideCallAction?: boolean;
  onDirections: (office: LocalizedContact) => void;
  onCall: (office: LocalizedContact) => void;
  onOpenWebsite: (office: LocalizedContact) => void;
}

/**
 * Government Office Branch card showing street address, visiting hours,
 * area badge, verified date, and direct Directions / Call / Website actions.
 */
export const OfficeCard = React.memo(function OfficeCard({
  office,
  hideCallAction = false,
  onDirections,
  onCall,
  onOpenWebsite,
}: OfficeCardProps) {
  const theme = useTheme();
  const strings = useStrings();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const canCall = !hideCallAction && isCallableNumber(office.value);
  const canOpenWeb = office.value.startsWith('https://');
  const canNavigate = Boolean(office.mapsUrl || office.geo || office.address);
  const verifiedBadge = isIsoDateString(office.lastVerified)
    ? formatString(strings.guide.verifiedDateLabel, { date: office.lastVerified })
    : null;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.iconCircle}>
          <Icon name="MapPin" size={theme.sizes.iconSm} color={theme.colors.actionPrimary} />
        </View>
        <View style={styles.titleCol}>
          <Text numberOfLines={2} style={styles.title}>
            {office.label}
          </Text>
          <View style={styles.badgeRow}>
            {office.area ? (
              <View style={styles.areaPill}>
                <Text style={styles.areaText}>{office.area}</Text>
              </View>
            ) : null}
            {verifiedBadge ? <Text style={styles.verifiedText}>{verifiedBadge}</Text> : null}
          </View>
        </View>
      </View>

      <View style={styles.detailBlock}>
        {office.address ? (
          <View style={styles.detailRow}>
            <Icon name="MapPin" size={theme.sizes.iconXs} color={theme.colors.textMuted} />
            <Text style={styles.detailText}>{office.address}</Text>
          </View>
        ) : null}
        <View style={styles.detailRow}>
          <Icon name="Clock" size={theme.sizes.iconXs} color={theme.colors.textMuted} />
          <Text style={office.hours ? styles.detailText : styles.mutedDetailText}>
            {office.hours || strings.contacts.hoursUnavailable}
          </Text>
        </View>
      </View>

      <View style={styles.actionRow}>
        {canNavigate ? (
          <Pressable
            onPress={() => {
              haptics.medium();
              onDirections(office);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${strings.contacts.directions} ${office.label}`}
            style={({ pressed }) => [styles.primaryPill, pressed && styles.pressed]}
          >
            <Icon name="ExternalLink" size={theme.sizes.iconXs} color={theme.colors.textOnPrimary} />
            <Text style={styles.primaryPillText}>{strings.contacts.directions}</Text>
          </Pressable>
        ) : null}

        {canCall ? (
          <Pressable
            onPress={() => {
              haptics.medium();
              onCall(office);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${strings.contacts.callOffice} ${office.label} ${office.value}`}
            style={({ pressed }) => [styles.secondaryPill, pressed && styles.pressed]}
          >
            <Icon name="Phone" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
            <Text style={styles.secondaryPillText}>{office.value}</Text>
          </Pressable>
        ) : null}

        {canOpenWeb ? (
          <Pressable
            onPress={() => {
              haptics.medium();
              onOpenWebsite(office);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${strings.contacts.openWebsite} ${office.label}`}
            style={({ pressed }) => [styles.secondaryPill, pressed && styles.pressed]}
          >
            <Icon name="Globe" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
            <Text style={styles.secondaryPillText}>{strings.contacts.openWebsite}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
});

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    card: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
    },
    iconCircle: {
      width: theme.sizes.avatarSm,
      height: theme.sizes.avatarSm,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      marginTop: 2,
    },
    titleCol: {
      flex: 1,
      minWidth: 0,
      gap: theme.spacing.xs,
    },
    title: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    badgeRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    areaPill: {
      backgroundColor: theme.colors.brandBlueTint9,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.sm,
      paddingVertical: 2,
    },
    areaText: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.actionPrimary,
    },
    verifiedText: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
    },
    detailBlock: {
      gap: theme.spacing.xs,
      paddingTop: theme.spacing.xxs,
    },
    detailRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    detailText: {
      ...theme.typography.caption,
      color: theme.colors.textSecondary,
      flex: 1,
    },
    mutedDetailText: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
      flex: 1,
    },
    actionRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing.sm,
      paddingTop: theme.spacing.xxs,
    },
    primaryPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      backgroundColor: theme.colors.actionPrimary,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      minHeight: theme.spacing.tapMin - theme.spacing.xs,
    },
    primaryPillText: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    secondaryPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      backgroundColor: theme.colors.bgField,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      minHeight: theme.spacing.tapMin - theme.spacing.xs,
    },
    secondaryPillText: {
      ...theme.typography.meta,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.actionPrimary,
      fontVariant: ['tabular-nums'],
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
