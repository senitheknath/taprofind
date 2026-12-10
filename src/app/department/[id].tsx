import React, { useCallback, useMemo } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { OfficeCard } from '@/components/features/OfficeCard';
import { AppHeader } from '@/components/ui/AppHeader';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStrings } from '@/content/useStrings';
import type { IconName } from '@/domain/types';
import type { LocalizedContact } from '@/hooks/useContacts';
import { useDepartments } from '@/hooks/useDepartments';
import { useTheme, type Theme } from '@/theme/useTheme';
import { callNumber, isCallableNumber } from '@/utils/callNumber';
import { haptics } from '@/utils/haptics';
import { openMapsDirections } from '@/utils/openMaps';
import { safeOpenUrl } from '@/utils/safeOpenUrl';

type ContactActionKind = 'web' | 'phone' | 'email' | 'none';
const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

function normalizePhoneDigits(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('94') && digits.length >= 11) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

function formatContactLabelForDepartment(label: string, departmentName: string): string {
  const trimmedLabel = label.trim();
  const trimmedDept = departmentName.trim();
  if (!trimmedLabel || !trimmedDept) return trimmedLabel;
  if (trimmedLabel.toLowerCase().startsWith(`${trimmedDept.toLowerCase()} `)) {
    const remainder = trimmedLabel.slice(trimmedDept.length).replace(/^[\s–—:-]+/, '').trim();
    if (remainder.length >= 2) {
      return remainder.charAt(0).toUpperCase() + remainder.slice(1);
    }
  }
  return trimmedLabel;
}

function resolveContactIcon(type: string): IconName {
  if (type === 'website' || type === 'url') return 'Globe';
  if (type === 'office' || type === 'address' || type === 'location') return 'MapPin';
  if (type === 'email') return 'Mail';
  return 'Phone';
}

function classifyContactAction(item: LocalizedContact): ContactActionKind {
  const value = item.value.trim();
  if (!value) return 'none';
  if (value.startsWith('https://')) return 'web';
  if (item.type === 'address' || item.type === 'location') return 'none';
  if ((item.type === 'email' || value.includes('@')) && EMAIL_PATTERN.test(value)) return 'email';
  if (isCallableNumber(value)) return 'phone';
  return 'none';
}

function resolveValueIcon(actionKind: ContactActionKind, type: string): IconName {
  switch (actionKind) {
    case 'web':
      return 'ExternalLink';
    case 'email':
      return 'Mail';
    case 'phone':
      return 'Phone';
    case 'none':
      return type === 'office' || type === 'address' || type === 'location' ? 'MapPin' : 'Info';
  }
}

async function openEmailAddress(email: string): Promise<boolean> {
  if (!EMAIL_PATTERN.test(email)) return false;
  try {
    const mailto = `mailto:${email}`;
    const supported = await Linking.canOpenURL(mailto);
    if (!supported) return false;
    await Linking.openURL(mailto);
    return true;
  } catch {
    return false;
  }
}

/**
 * Taprofind Department Detail Screen:
 * Displays a single Sri Lankan government department/agency along with its main hotline,
 * official portal, email, all linked contacts, office branches, visiting hours, and directions.
 */
export default function DepartmentDetailScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { departments, isPending, isRefetching, error, offline, refresh } = useDepartments();

  const department = useMemo(
    () => departments.find((item) => item.id === id) ?? null,
    [departments, id],
  );

  const contactPhoneDigits = useMemo(() => {
    const set = new Set<string>();
    for (const item of department?.contacts ?? []) {
      if (isCallableNumber(item.value)) {
        const normalized = normalizePhoneDigits(item.value);
        if (normalized) set.add(normalized);
      }
    }
    return set;
  }, [department?.contacts]);

  const showHeroHotline = Boolean(
    department?.hotline &&
      isCallableNumber(department.hotline) &&
      !contactPhoneDigits.has(normalizePhoneDigits(department.hotline)),
  );

  // Only show separate branch offices below; HQ address/directions already live in the hero card.
  const branchOffices = useMemo(() => {
    if (!department) return [];
    const heroAddress = department.address.trim().toLowerCase();
    return department.offices.filter((office) => {
      if (office.id === `${department.id}_hq`) return false;
      const officeAddress = office.address.trim().toLowerCase();
      if (heroAddress && officeAddress && officeAddress === heroAddress) return false;
      return true;
    });
  }, [department]);

  const handleBack = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/contacts');
  }, [router]);

  const handleCall = useCallback(
    (number: string) => {
      void callNumber(number).then((opened) => {
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const handleOpenWebsite = useCallback(
    (url: string) => {
      void safeOpenUrl(url).then((opened) => {
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const handleOpenEmail = useCallback(
    (email: string) => {
      void openEmailAddress(email).then((opened) => {
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const handleDirections = useCallback(
    (target: {
      mapsUrl?: string | null;
      geo?: { lat: number; lng: number } | null;
      address?: string;
      label?: string;
    }) => {
      void openMapsDirections(target).then((opened) => {
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings.data.linkUnavailable],
  );

  const handleContactPress = useCallback(
    (item: LocalizedContact) => {
      const actionKind = classifyContactAction(item);
      if (actionKind === 'none') return;
      haptics.medium();
      if (actionKind === 'web') {
        handleOpenWebsite(item.value);
        return;
      }
      if (actionKind === 'email') {
        handleOpenEmail(item.value);
        return;
      }
      handleCall(item.value);
    },
    [handleCall, handleOpenEmail, handleOpenWebsite],
  );

  return (
    <View style={styles.screen}>
      <AppHeader title={strings.contacts.headerTitle} onBackPress={handleBack} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              void refresh().catch(() => undefined);
            }}
            tintColor={theme.colors.actionPrimary}
          />
        }
      >
        <DataState error={error} offline={offline} onRetry={refresh} />

        {isPending ? (
          <View style={styles.heroCard}>
            <Skeleton width="72%" height={22} />
            <Skeleton width="50%" height={14} />
            <Skeleton width="88%" height={14} />
          </View>
        ) : !department ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{strings.contacts.departmentNotFound}</Text>
          </View>
        ) : (
          <>
            {/* Department Hero Overview */}
            <View style={styles.heroCard}>
              <View style={styles.heroHeader}>
                <View style={styles.heroIconCircle}>
                  <Icon
                    name={department.iconName}
                    size={theme.sizes.iconLg}
                    color={theme.colors.actionPrimary}
                  />
                </View>
                <View style={styles.heroTitleCol}>
                  <Text accessibilityRole="header" style={styles.heroTitle}>
                    {department.name}
                  </Text>
                  {department.area ? (
                    <Text style={styles.heroArea}>{department.area}</Text>
                  ) : null}
                </View>
              </View>

              {department.address ? (
                <View style={styles.metaRow}>
                  <Icon name="MapPin" size={theme.sizes.iconXs} color={theme.colors.textMuted} />
                  <Text style={styles.metaText}>{department.address}</Text>
                </View>
              ) : null}

              {department.hours ? (
                <View style={styles.metaRow}>
                  <Icon name="Clock" size={theme.sizes.iconXs} color={theme.colors.textMuted} />
                  <Text style={styles.metaText}>{department.hours}</Text>
                </View>
              ) : null}

              {(showHeroHotline ||
                department.website ||
                department.email ||
                department.address ||
                department.geo ||
                department.mapsUrl) ? (
                <View style={styles.quickActionRow}>
                  {showHeroHotline ? (
                    <Pressable
                      onPress={() => {
                        haptics.medium();
                        handleCall(department.hotline);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${strings.contacts.mainHotline} ${department.hotline}`}
                      style={({ pressed }) => [styles.primaryPill, pressed && styles.pressed]}
                    >
                      <Icon name="Phone" size={theme.sizes.iconXs} color={theme.colors.textOnPrimary} />
                      <Text style={styles.primaryPillText}>{department.hotline}</Text>
                    </Pressable>
                  ) : null}

                  {department.website && department.website.startsWith('https://') ? (
                    <Pressable
                      onPress={() => {
                        haptics.medium();
                        handleOpenWebsite(department.website);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${strings.contacts.openWebsite} ${department.name}`}
                      style={({ pressed }) => [styles.secondaryPill, pressed && styles.pressed]}
                    >
                      <Icon name="Globe" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                      <Text style={styles.secondaryPillText}>{strings.contacts.openWebsite}</Text>
                    </Pressable>
                  ) : null}

                  {department.email && EMAIL_PATTERN.test(department.email) ? (
                    <Pressable
                      onPress={() => {
                        haptics.medium();
                        handleOpenEmail(department.email);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${strings.contacts.emailOffice} ${department.email}`}
                      style={({ pressed }) => [styles.secondaryPill, pressed && styles.pressed]}
                    >
                      <Icon name="Mail" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                      <Text style={styles.secondaryPillText}>{strings.contacts.emailOffice}</Text>
                    </Pressable>
                  ) : null}

                  {(department.mapsUrl || department.geo || department.address) ? (
                    <Pressable
                      onPress={() => {
                        haptics.medium();
                        handleDirections({
                          mapsUrl: department.mapsUrl,
                          geo: department.geo,
                          address: department.address,
                          label: department.name,
                        });
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={`${strings.contacts.directions} ${department.name}`}
                      style={({ pressed }) => [styles.secondaryPill, pressed && styles.pressed]}
                    >
                      <Icon name="MapPin" size={theme.sizes.iconXs} color={theme.colors.actionPrimary} />
                      <Text style={styles.secondaryPillText}>{strings.contacts.directions}</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>

            {/* All Contacts Related to This Department */}
            <View style={styles.section}>
              <Text style={styles.eyebrow}>
                {strings.contacts.departmentContactsTitle.toUpperCase()}
              </Text>

              {department.contacts.length > 0 ? (
                <View style={styles.groupedCard}>
                  {department.contacts.map((item, idx) => {
                    const iconName = resolveContactIcon(item.type);
                    const actionKind = classifyContactAction(item);
                    const interactive = actionKind !== 'none';
                    const displayLabel = formatContactLabelForDepartment(
                      item.label,
                      department.name,
                    );
                    const subtitle =
                      item.hours ||
                      item.address ||
                      (actionKind === 'phone' ? strings.contacts.tapToCall : '');
                    const valueIcon = resolveValueIcon(actionKind, item.type);
                    const canNavigate = Boolean(item.mapsUrl || item.geo || item.address);

                    const rowContent = (
                      <>
                        <View style={styles.softIconCircle}>
                          <Icon
                            name={iconName}
                            size={theme.sizes.iconSm}
                            color={theme.colors.actionPrimary}
                          />
                        </View>
                        <View style={styles.contactText}>
                          <Text numberOfLines={2} style={styles.contactTitle}>
                            {displayLabel}
                          </Text>
                          {subtitle ? (
                            <Text numberOfLines={2} style={styles.contactSubtitle}>
                              {subtitle}
                            </Text>
                          ) : null}
                          {item.value ? (
                            <View style={styles.valueRow}>
                              <Icon
                                name={valueIcon}
                                size={theme.sizes.iconXs}
                                color={
                                  interactive ? theme.colors.actionPrimary : theme.colors.textMuted
                                }
                              />
                              <Text
                                numberOfLines={interactive ? 1 : 2}
                                style={interactive ? styles.valueText : styles.staticValueText}
                              >
                                {item.value}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </>
                    );

                    return (
                      <View key={item.id}>
                        <View style={styles.contactOuterRow}>
                          {interactive ? (
                            <Pressable
                              onPress={() => handleContactPress(item)}
                              accessibilityRole="button"
                              accessibilityLabel={`${item.label} ${item.value}`}
                              style={({ pressed }) => [
                                styles.contactRowMain,
                                pressed && styles.pressed,
                              ]}
                            >
                              {rowContent}
                            </Pressable>
                          ) : (
                            <View
                              accessible
                              accessibilityLabel={`${item.label} ${item.value}`.trim()}
                              style={styles.contactRowMain}
                            >
                              {rowContent}
                            </View>
                          )}

                          {canNavigate ? (
                            <Pressable
                              onPress={() => {
                                haptics.medium();
                                handleDirections({
                                  mapsUrl: item.mapsUrl,
                                  geo: item.geo,
                                  address: item.address,
                                  label: item.label,
                                });
                              }}
                              accessibilityRole="button"
                              accessibilityLabel={`${strings.contacts.directions} ${item.label}`}
                              style={({ pressed }) => [
                                styles.mapShortcutBtn,
                                pressed && styles.pressed,
                              ]}
                            >
                              <Icon
                                name="MapPin"
                                size={theme.sizes.iconSm}
                                color={theme.colors.actionPrimary}
                              />
                            </Pressable>
                          ) : null}
                        </View>
                        {idx < department.contacts.length - 1 ? (
                          <View style={styles.divider} />
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>{strings.contacts.departmentEmptyContacts}</Text>
                </View>
              )}
            </View>

            {/* Separate Branch Offices for This Department */}
            {branchOffices.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.eyebrow}>
                  {strings.contacts.departmentOfficesTitle.toUpperCase()}
                </Text>

                <View style={styles.officeStack}>
                  {branchOffices.map((office) => (
                    <OfficeCard
                      key={office.id}
                      office={office}
                      hideCallAction={
                        isCallableNumber(office.value) &&
                        (contactPhoneDigits.has(normalizePhoneDigits(office.value)) ||
                          (showHeroHotline &&
                            normalizePhoneDigits(office.value) ===
                              normalizePhoneDigits(department.hotline)))
                      }
                      onDirections={(item) =>
                        handleDirections({
                          mapsUrl: item.mapsUrl,
                          geo: item.geo,
                          address: item.address,
                          label: item.label,
                        })
                      }
                      onCall={(item) => handleCall(item.value)}
                      onOpenWebsite={(item) => handleOpenWebsite(item.value)}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.bgCanvas,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: theme.spacing.lg,
      paddingTop: theme.spacing.md,
      paddingBottom: theme.spacing['3xl'],
      gap: theme.spacing.lg,
    },
    heroCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      padding: theme.spacing.lg,
      gap: theme.spacing.md,
    },
    heroHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
    },
    heroIconCircle: {
      width: theme.sizes.avatarLg,
      height: theme.sizes.avatarLg,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    heroTitleCol: {
      flex: 1,
      minWidth: 0,
      gap: theme.spacing.xxs,
    },
    heroTitle: {
      ...theme.typography.screenTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    heroArea: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.sm,
    },
    metaText: {
      ...theme.typography.caption,
      color: theme.colors.textSecondary,
      flex: 1,
    },
    quickActionRow: {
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
      fontVariant: ['tabular-nums'],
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
    },
    section: {
      gap: theme.spacing.md,
    },
    eyebrow: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      letterSpacing: 0.7,
      paddingHorizontal: theme.spacing.xs,
    },
    groupedCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      overflow: 'hidden',
    },
    contactOuterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingRight: theme.spacing.sm,
    },
    contactRowMain: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      minHeight: theme.spacing.tapMin + theme.spacing.md,
    },
    mapShortcutBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    softIconCircle: {
      width: theme.sizes.avatarSm,
      height: theme.sizes.avatarSm,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      marginTop: 2,
    },
    contactText: {
      flex: 1,
      minWidth: 0,
      gap: theme.spacing.xxs,
    },
    contactTitle: {
      ...theme.typography.cardTitle,
      color: theme.colors.textPrimary,
    },
    contactSubtitle: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    valueRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.xs,
      paddingTop: theme.spacing.xxs,
    },
    valueText: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.actionPrimary,
      fontVariant: ['tabular-nums'],
    },
    staticValueText: {
      ...theme.typography.agency,
      color: theme.colors.textSecondary,
      flex: 1,
    },
    divider: {
      height: theme.border.hairline,
      backgroundColor: theme.colors.borderSubtle,
      marginLeft: theme.spacing.lg + theme.sizes.avatarSm + theme.spacing.md,
    },
    officeStack: {
      gap: theme.spacing.md,
    },
    emptyCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.xl,
      alignItems: 'center',
    },
    emptyText: {
      ...theme.typography.body,
      color: theme.colors.textMuted,
      textAlign: 'center',
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
