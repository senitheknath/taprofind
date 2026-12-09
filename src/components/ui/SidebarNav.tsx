import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { usePathname, useRouter } from 'expo-router';
import { useStrings } from '@/content/useStrings';
import type { IconName } from '@/domain/types';
import { useAuth } from '@/services/auth/AuthProvider';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';
import { Icon } from './Icon';

interface SidebarContextValue {
  isOpen: boolean;
  openSidebar: () => void;
  closeSidebar: () => void;
}

const SidebarContext = createContext<SidebarContextValue | null>(null);

export function useSidebar() {
  return useContext(SidebarContext);
}

interface NavItem {
  id: string;
  label: string;
  icon: IconName;
  matchPaths: readonly string[];
  onPress: () => void;
}

const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/**
 * Beautiful UI Sidebar Nav provider & animated drawer with gliding active highlight,
 * grouped sections, Taprofind header, and user account footer.
 */
export function SidebarProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const openSidebar = useCallback(() => {
    haptics.selection();
    setIsOpen(true);
  }, []);
  const closeSidebar = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <SidebarContext.Provider value={{ isOpen, openSidebar, closeSidebar }}>
      {children}
      <SidebarDrawer isOpen={isOpen} onClose={closeSidebar} />
    </SidebarContext.Provider>
  );
}

const SidebarDrawer = React.memo(function SidebarDrawer({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const theme = useTheme();
  const strings = useStrings();
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const reducedMotion = useReducedMotion();
  const { width: screenWidth } = useWindowDimensions();
  const drawerWidth = Math.min(theme.sizes.sidebarMaxWidth, Math.round(screenWidth * 0.82));
  const styles = useMemo(() => createStyles(theme, drawerWidth), [theme, drawerWidth]);

  const translateX = useSharedValue(-drawerWidth);
  const backdropOpacity = useSharedValue(0);
  const activeY = useSharedValue(0);
  const [rowOffsets, setRowOffsets] = useState<Record<string, number>>({});

  useEffect(() => {
    if (isOpen) {
      if (reducedMotion) {
        translateX.set(0);
        backdropOpacity.set(1);
      } else {
        translateX.set(withSpring(0, theme.motion.spring.sheet));
        backdropOpacity.set(withTiming(1, { duration: theme.motion.duration.normal, easing: EASE_OUT }));
      }
      return;
    }
    if (reducedMotion) {
      translateX.set(-drawerWidth);
      backdropOpacity.set(0);
      return;
    }
    translateX.set(withTiming(-drawerWidth, { duration: theme.motion.duration.normal, easing: EASE_OUT }));
    backdropOpacity.set(withTiming(0, { duration: theme.motion.duration.normal, easing: EASE_OUT }));
  }, [isOpen, drawerWidth, reducedMotion, translateX, backdropOpacity, theme.motion.duration.normal, theme.motion.spring.sheet]);

  const navigate = useCallback(
    (action: () => void) => {
      haptics.selection();
      onClose();
      action();
    },
    [onClose],
  );

  const browseItems: NavItem[] = useMemo(
    () => [
      {
        id: 'home',
        label: strings.tabs.home,
        icon: 'Home',
        matchPaths: ['/', '/index'],
        onPress: () => navigate(() => router.navigate('/(tabs)')),
      },
      {
        id: 'search',
        label: strings.tabs.search,
        icon: 'Search',
        matchPaths: ['/search', '/search-results'],
        onPress: () => navigate(() => router.navigate('/(tabs)/search')),
      },
      {
        id: 'categories',
        label: strings.tabs.categories,
        icon: 'Grid',
        matchPaths: ['/categories', '/category'],
        onPress: () => navigate(() => router.navigate('/(tabs)/categories')),
      },
      {
        id: 'saved',
        label: strings.tabs.saved,
        icon: 'Bookmark',
        matchPaths: ['/saved'],
        onPress: () => navigate(() => router.navigate('/(tabs)/saved')),
      },
    ],
    [strings, navigate, router],
  );

  const libraryItems: NavItem[] = useMemo(
    () => [
      {
        id: 'gazettes',
        label: strings.more.gazettesTitle,
        icon: 'Scale',
        matchPaths: [],
        onPress: () =>
          navigate(() => router.push({ pathname: '/search-results', params: { browse: '1', type: 'gazette' } })),
      },
      {
        id: 'feedback',
        label: strings.more.feedbackTitle,
        icon: 'Flag',
        matchPaths: ['/feedback'],
        onPress: () => navigate(() => router.push('/feedback')),
      },
      {
        id: 'more',
        label: strings.tabs.more,
        icon: 'Sliders',
        matchPaths: ['/more'],
        onPress: () => navigate(() => router.navigate('/(tabs)/more')),
      },
    ],
    [strings, navigate, router],
  );

  const activeItem = useMemo(() => {
    const all = [...browseItems, ...libraryItems];
    return all.find((item) => item.matchPaths.some((p) => pathname === p || (p !== '/' && pathname.startsWith(p)))) ?? browseItems[0];
  }, [browseItems, libraryItems, pathname]);

  useEffect(() => {
    if (!activeItem) return;
    const y = rowOffsets[activeItem.id];
    if (typeof y === 'number') {
      if (reducedMotion) activeY.set(y);
      else activeY.set(withSpring(y, theme.motion.spring.snappy));
    }
  }, [activeItem, rowOffsets, reducedMotion, activeY, theme.motion.spring.snappy]);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-16, 16])
    .onUpdate((event) => {
      if (event.translationX < 0) {
        translateX.set(Math.max(-drawerWidth, event.translationX));
      }
    })
    .onEnd((event) => {
      if (event.translationX < -drawerWidth * 0.25 || event.velocityX < -500) {
        scheduleOnRN(onClose);
      } else {
        translateX.set(withSpring(0, theme.motion.spring.sheet));
      }
    });

  const drawerStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));

  const scrimStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.get(),
  }));

  const glideStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: activeY.get() }],
  }));

  const initial = user
    ? (user.displayName ?? user.email ?? 'U').slice(0, 1).toLocaleUpperCase()
    : strings.auth.guestLabel.slice(0, 1).toLocaleUpperCase();

  return (
    <View
      style={styles.overlay}
      pointerEvents={isOpen ? 'auto' : 'none'}
      aria-hidden={!isOpen}
      {...Platform.select({ web: { inert: !isOpen } })}
      accessibilityElementsHidden={!isOpen}
      importantForAccessibility={isOpen ? 'yes' : 'no-hide-descendants'}
    >
      <Animated.View style={[styles.scrim, scrimStyle]}>
        <Pressable
          style={styles.scrimTouch}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={strings.common.closeA11y}
        />
      </Animated.View>

      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.drawer, drawerStyle]}>
          <SafeAreaView edges={['top', 'bottom']} style={styles.safeArea}>
            <View style={styles.workspaceHeader}>
              <BrandLogo variant="wordmark" width={124} />

              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel={strings.common.closeA11y}
                style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              >
                <Icon name="Close" size={theme.sizes.iconMd} color={theme.colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
              <View style={styles.group}>
                <Text style={styles.groupLabel}>{strings.sidebar.browseGroup}</Text>
                <View style={styles.glidingContainer}>
                  {activeItem && typeof rowOffsets[activeItem.id] === 'number' && browseItems.some((b) => b.id === activeItem.id) ? (
                    <Animated.View pointerEvents="none" style={[styles.glidingPill, glideStyle]} />
                  ) : null}
                  {browseItems.map((item) => {
                    const selected = activeItem?.id === item.id;
                    return (
                      <Pressable
                        key={item.id}
                        onLayout={(e) => {
                          const y = e.nativeEvent.layout.y;
                          setRowOffsets((prev) => (prev[item.id] === y ? prev : { ...prev, [item.id]: y }));
                        }}
                        onPress={item.onPress}
                        accessibilityRole="button"
                        accessibilityLabel={item.label}
                        accessibilityState={{ selected }}
                        style={styles.navRow}
                      >
                        <Icon
                          name={item.icon}
                          size={theme.sizes.iconMd}
                          color={selected ? theme.colors.actionPrimary : theme.colors.textSecondary}
                        />
                        <Text
                          numberOfLines={1}
                          style={[styles.navLabel, selected && styles.navLabelActive]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.group}>
                <Text style={styles.groupLabel}>{strings.sidebar.libraryGroup}</Text>
                {libraryItems.map((item) => {
                  const selected = activeItem?.id === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={item.onPress}
                      accessibilityRole="button"
                      accessibilityLabel={item.label}
                      accessibilityState={{ selected }}
                      style={({ pressed }) => [
                        styles.navRow,
                        selected && styles.navRowSelectedStatic,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Icon
                        name={item.icon}
                        size={theme.sizes.iconMd}
                        color={selected ? theme.colors.actionPrimary : theme.colors.textSecondary}
                      />
                      <Text
                        numberOfLines={1}
                        style={[styles.navLabel, selected && styles.navLabelActive]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.footer}>
              <Pressable
                onPress={() => navigate(() => router.push(user ? '/account' : '/(onboarding)/welcome'))}
                accessibilityRole="button"
                accessibilityLabel={user ? strings.account.title : strings.auth.googleButton}
                style={({ pressed }) => [styles.accountCard, pressed && styles.pressed]}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarInitial}>{initial}</Text>
                </View>
                <View style={styles.accountCopy}>
                  <Text numberOfLines={1} style={styles.accountName}>
                    {user ? (user.displayName ?? strings.account.title) : strings.auth.guestLabel}
                  </Text>
                  <Text numberOfLines={1} style={styles.accountEmail}>
                    {user?.email ?? strings.auth.googleButton}
                  </Text>
                </View>
                <Icon name="ChevronRight" size={theme.sizes.iconSm} color={theme.colors.textMuted} />
              </Pressable>
            </View>
          </SafeAreaView>
        </Animated.View>
      </GestureDetector>
    </View>
  );
});

function createStyles(theme: Theme, drawerWidth: number) {
  const styles = StyleSheet.create({
    overlay: {
      ...StyleSheet.absoluteFill,
      zIndex: 50,
    },
    scrim: {
      ...StyleSheet.absoluteFill,
      backgroundColor: theme.colors.scrim,
    },
    scrimTouch: {
      flex: 1,
    },
    drawer: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      width: drawerWidth,
      backgroundColor: theme.colors.bgSurface,
      borderRightWidth: theme.border.hairline,
      borderRightColor: theme.colors.borderSubtle,
      ...theme.elevation.floating,
    },
    safeArea: {
      flex: 1,
    },
    workspaceHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderBottomWidth: theme.border.hairline,
      borderBottomColor: theme.colors.borderSubtle,
    },
    closeBtn: {
      minWidth: theme.spacing.tapMin,
      minHeight: theme.spacing.tapMin,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radius.sm,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      padding: theme.spacing.md,
      gap: theme.spacing.lg,
    },
    group: {
      gap: theme.spacing.xs,
    },
    groupLabel: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      paddingHorizontal: theme.spacing.sm,
      paddingBottom: theme.spacing.xs,
    },
    glidingContainer: {
      position: 'relative',
      gap: theme.spacing.xxs,
    },
    glidingPill: {
      position: 'absolute',
      left: 0,
      right: 0,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.sm,
      backgroundColor: theme.colors.brandBlueTint9,
    },
    navRow: {
      minHeight: theme.spacing.tapMin,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.md,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.sm,
    },
    navRowSelectedStatic: {
      backgroundColor: theme.colors.brandBlueTint9,
    },
    navLabel: {
      ...theme.typography.bodyMedium,
      color: theme.colors.textSecondary,
      flex: 1,
    },
    navLabelActive: {
      color: theme.colors.textLink,
      fontFamily: theme.fontFamilies.headingSemiBold,
    },
    footer: {
      borderTopWidth: theme.border.hairline,
      borderTopColor: theme.colors.borderSubtle,
      padding: theme.spacing.md,
    },
    accountCard: {
      minHeight: theme.spacing.tapMin,
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      borderRadius: theme.radius.md,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      backgroundColor: theme.colors.bgInset,
      padding: theme.spacing.sm,
    },
    avatar: {
      width: theme.sizes.avatarSm,
      height: theme.sizes.avatarSm,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarInitial: {
      ...theme.typography.agency,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    accountCopy: {
      flex: 1,
    },
    accountName: {
      ...theme.typography.agency,
      color: theme.colors.textPrimary,
    },
    accountEmail: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
    },
    pressed: {
      backgroundColor: theme.colors.bgHover,
    },
  });
  return styles;
}
