import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { DataState } from '@/components/ui/DataState';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { useStrings } from '@/content/useStrings';
import { useDepartments } from '@/hooks/useDepartments';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { MAX_QUERY_LENGTH } from '@/utils/sanitizeQuery';

/**
 * Taprofind Departments Directory Screen:
 * Displays compact rounded cards per Sri Lankan government department;
 * tapping opens /department/[id] with all linked contacts and office details.
 */
export default function DepartmentsScreen() {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const styles = useMemo(() => createStyles(theme), [theme]);

  const directory = useDepartments();
  const [query, setQuery] = useState('');

  const normalizedQuery = query.normalize('NFC').trim().toLowerCase();

  const filteredDepartments = useMemo(() => {
    if (!normalizedQuery) return directory.departments;
    return directory.departments.filter((dept) => {
      const contactBits = dept.contacts.map(
        (c) => `${c.label} ${c.value} ${c.address} ${c.hours}`,
      );
      const haystack = [
        dept.name,
        dept.hotline,
        dept.website,
        dept.email,
        dept.address,
        dept.hours,
        ...contactBits,
      ]
        .filter(Boolean)
        .join(' ')
        .normalize('NFC')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [directory.departments, normalizedQuery]);

  const handleRefresh = useCallback(() => {
    void directory.refresh().catch(() => undefined);
  }, [directory]);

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
              refreshing={directory.isRefetching}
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
            error={directory.error}
            offline={directory.offline}
            onRetry={handleRefresh}
          />

          <View style={styles.section}>
            <Text style={styles.eyebrow}>
              {strings.contacts.governmentServicesTitle.toUpperCase()}
            </Text>

            {directory.isPending ? (
              <View style={styles.cardList}>
                <View style={styles.departmentCard}>
                  <Skeleton width={44} height={44} rounded="pill" />
                  <View style={styles.skeletonText}>
                    <Skeleton width="65%" height={16} />
                  </View>
                </View>
                <View style={styles.departmentCard}>
                  <Skeleton width={44} height={44} rounded="pill" />
                  <View style={styles.skeletonText}>
                    <Skeleton width="58%" height={16} />
                  </View>
                </View>
                <View style={styles.departmentCard}>
                  <Skeleton width={44} height={44} rounded="pill" />
                  <View style={styles.skeletonText}>
                    <Skeleton width="62%" height={16} />
                  </View>
                </View>
              </View>
            ) : filteredDepartments.length > 0 ? (
              <View style={styles.cardList}>
                {filteredDepartments.map((dept) => (
                  <Pressable
                    key={dept.id}
                    onPress={() => {
                      haptics.selection();
                      router.push({ pathname: '/department/[id]', params: { id: dept.id } });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={dept.name}
                    style={({ pressed }) => [
                      styles.departmentCard,
                      pressed && styles.pressed,
                    ]}
                  >
                    <View style={styles.deptIconCircle}>
                      <Icon
                        name="Building2"
                        size={theme.sizes.iconMd}
                        color={theme.colors.actionPrimary}
                      />
                    </View>
                    <View style={styles.deptCopy}>
                      <Text numberOfLines={2} style={styles.deptTitle}>
                        {dept.name}
                      </Text>
                    </View>
                    <Icon
                      name="ChevronRight"
                      size={theme.sizes.iconSm}
                      color={theme.colors.textMuted}
                    />
                  </Pressable>
                ))}
              </View>
            ) : !directory.error ? (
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
    section: {
      gap: theme.spacing.md,
    },
    eyebrow: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      letterSpacing: 0.7,
      paddingHorizontal: theme.spacing.xs,
    },
    cardList: {
      gap: theme.spacing.md,
    },
    departmentCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md + theme.spacing.xxs,
      gap: theme.spacing.md,
      minHeight: theme.spacing.tapMin + theme.spacing.lg,
    },
    deptIconCircle: {
      width: theme.sizes.avatarLg - theme.spacing.xs,
      height: theme.sizes.avatarLg - theme.spacing.xs,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brand100,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    deptCopy: {
      flex: 1,
      minWidth: 0,
      gap: theme.spacing.xxs,
    },
    deptTitle: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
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
