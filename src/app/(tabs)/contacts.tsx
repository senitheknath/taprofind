import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStrings } from '@/content/useStrings';
import type { IconName } from '@/domain/types';
import { useContacts, type LocalizedContact } from '@/hooks/useContacts';
import { useTheme, type Theme } from '@/theme/useTheme';
import { callNumber, isCallableNumber } from '@/utils/callNumber';
import { haptics } from '@/utils/haptics';
import { safeOpenUrl } from '@/utils/safeOpenUrl';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';

type ContactActionKind = 'web' | 'phone' | 'email' | 'none';

const EMAIL_PATTERN = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;

function resolveContactIcon(type: string): IconName {
  if (type === 'website' || type === 'url') return 'Globe';
  if (type === 'address' || type === 'location') return 'MapPin';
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
      return type === 'address' || type === 'location' ? 'MapPin' : 'Info';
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
 * Taprofind Contacts Screen:
 * - Displays active Sri Lankan government service contacts fetched from Firestore
 */
export default function ContactsScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const contacts = useContacts();
  const [query, setQuery] = useState('');

  const normalizedQuery = query.normalize('NFC').trim().toLowerCase();
  const filteredItems = useMemo(() => {
    if (!normalizedQuery) return contacts.items;
    return contacts.items.filter((item) => {
      const haystack = [item.label, item.value, item.address, item.hours]
        .filter(Boolean)
        .join(' ')
        .normalize('NFC')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [contacts.items, normalizedQuery]);

  const handleRefresh = useCallback(() => {
    void contacts.refresh().catch(() => undefined);
  }, [contacts]);

  const handleContactPress = useCallback(
    (item: LocalizedContact) => {
      const actionKind = classifyContactAction(item);
      if (actionKind === 'none') return;
      haptics.medium();
      if (actionKind === 'web') {
        void safeOpenUrl(item.value).then((opened) => {
          if (!opened) Alert.alert(strings.data.linkUnavailable);
        });
        return;
      }
      if (actionKind === 'email') {
        void openEmailAddress(item.value).then((opened) => {
          if (!opened) Alert.alert(strings.data.linkUnavailable);
        });
        return;
      }
      void callNumber(item.value).then((opened) => {
        if (!opened) Alert.alert(strings.data.linkUnavailable);
      });
    },
    [strings],
  );

  return (
    <View style={styles.screen}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={contacts.isRefetching}
              onRefresh={handleRefresh}
              tintColor={theme.colors.actionPrimary}
            />
          }
        >
          <Text accessibilityRole="header" style={styles.pageTitle}>
            {strings.contacts.headerTitle}
          </Text>

          <View style={styles.searchCard}>
            <View style={styles.searchIconWrap}>
              <Icon name="Search" size={theme.sizes.iconMd} color={theme.colors.textMuted} />
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={strings.contacts.searchPlaceholder}
              placeholderTextColor={theme.colors.textMuted}
              keyboardAppearance={theme.mode}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              maxLength={MAX_QUERY_LENGTH}
              accessibilityLabel={strings.contacts.searchPlaceholder}
              style={styles.searchInput}
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => {
                  haptics.selection();
                  setQuery('');
                }}
                accessibilityRole="button"
                accessibilityLabel={strings.contacts.clearSearchA11y}
                style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
              >
                <Icon name="Close" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <DataState
            error={contacts.error}
            offline={contacts.offline}
            onRetry={handleRefresh}
          />

          <View style={styles.section}>
            <Text style={styles.eyebrow}>
              {strings.contacts.governmentServicesTitle.toUpperCase()}
            </Text>

            {contacts.isPending ? (
              <View style={styles.groupedCard}>
                <View style={styles.skeletonRow}>
                  <Skeleton width={40} height={40} rounded="pill" />
                  <View style={styles.skeletonText}>
                    <Skeleton width="65%" height={16} />
                    <Skeleton width="40%" height={12} />
                  </View>
                </View>
                <View style={styles.divider} />
                <View style={styles.skeletonRow}>
                  <Skeleton width={40} height={40} rounded="pill" />
                  <View style={styles.skeletonText}>
                    <Skeleton width="58%" height={16} />
                    <Skeleton width="36%" height={12} />
                  </View>
                </View>
                <View style={styles.divider} />
                <View style={styles.skeletonRow}>
                  <Skeleton width={40} height={40} rounded="pill" />
                  <View style={styles.skeletonText}>
                    <Skeleton width="62%" height={16} />
                    <Skeleton width="32%" height={12} />
                  </View>
                </View>
              </View>
            ) : filteredItems.length > 0 ? (
              <View style={styles.groupedCard}>
                {filteredItems.map((item, idx) => {
                  const iconName = resolveContactIcon(item.type);
                  const actionKind = classifyContactAction(item);
                  const interactive = actionKind !== 'none';
                  const subtitle =
                    item.hours || item.address || (actionKind === 'phone' ? strings.contacts.tapToCall : '');
                  const valueIcon = resolveValueIcon(actionKind, item.type);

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
                          {item.label}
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
                      {interactive ? (
                        <Pressable
                          onPress={() => handleContactPress(item)}
                          accessibilityRole="button"
                          accessibilityLabel={`${item.label} ${item.value}`}
                          style={({ pressed }) => [styles.contactRow, pressed && styles.pressed]}
                        >
                          {rowContent}
                        </Pressable>
                      ) : (
                        <View
                          accessible
                          accessibilityLabel={`${item.label} ${item.value}`.trim()}
                          style={styles.contactRow}
                        >
                          {rowContent}
                        </View>
                      )}
                      {idx < filteredItems.length - 1 ? <View style={styles.divider} /> : null}
                    </View>
                  );
                })}
              </View>
            ) : !contacts.error ? (
              normalizedQuery ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>{strings.contacts.noResults}</Text>
                </View>
              ) : (
                <DataState empty />
              )
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

function createStyles(theme: Theme) {
  const styles = StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.bgCanvas,
    },
    safeArea: {
      flex: 1,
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
    pageTitle: {
      ...theme.typography.largeTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    searchCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.lg + theme.spacing.xxs,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingLeft: theme.spacing.sm,
      paddingRight: theme.spacing.sm,
      minHeight: theme.spacing.tapMin + theme.spacing.sm,
      gap: theme.spacing.xs,
    },
    searchIconWrap: {
      width: theme.spacing.tapMin - theme.spacing.sm,
      height: theme.spacing.tapMin,
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchInput: {
      flex: 1,
      minHeight: theme.spacing.tapMin,
      ...theme.typography.body,
      color: theme.colors.textPrimary,
    },
    clearBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      alignItems: 'center',
      justifyContent: 'center',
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
    section: {
      gap: theme.spacing.sm,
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
    contactRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      minHeight: theme.spacing.tapMin + theme.spacing.md,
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
    skeletonRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
    },
    skeletonText: {
      flex: 1,
      gap: theme.spacing.xs,
    },
    pressed: {
      opacity: 0.72,
    },
  });
  return styles;
}
