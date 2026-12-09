/* eslint-disable react-native/no-unused-styles -- Shared page styles consumed by screens. */
import React, { useMemo, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/useTheme';
import { AppHeader } from './AppHeader';
import { useSidebar } from './SidebarNav';

export function usePageStyles() {
  const t = useTheme();
  return useMemo(
    () =>
      StyleSheet.create({
        screen: { flex: 1, backgroundColor: t.colors.bgCanvas },
        body: { padding: t.spacing.lg, gap: t.spacing.md, paddingBottom: t.spacing['3xl'] },
        text: { ...t.typography.body, color: t.colors.textBody },
        secondary: { ...t.typography.caption, color: t.colors.textMuted },
        title: { ...t.typography.sectionTitle, color: t.colors.textPrimary },
        input: {
          ...t.typography.body,
          color: t.colors.textPrimary,
          backgroundColor: t.colors.bgField,
          padding: t.spacing.md,
          borderRadius: t.radius.lg,
          minHeight: t.sizes.inputMinHeight,
          textAlignVertical: 'top',
        },
        image: { width: '100%', height: t.sizes.imagePreviewHeight, resizeMode: 'contain' },
      }),
    [t],
  );
}

export function Screen({
  title,
  subtitle,
  eyebrow,
  children,
  back = true,
  rightSlot,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  children: ReactNode;
  back?: boolean;
  rightSlot?: ReactNode;
}) {
  const s = usePageStyles();
  const router = useRouter();
  const sidebar = useSidebar();

  return (
    <View style={s.screen}>
      <AppHeader
        title={title}
        subtitle={subtitle}
        eyebrow={eyebrow}
        onBackPress={
          back
            ? () => {
                if (router.canGoBack()) router.back();
                else router.replace('/(tabs)');
              }
            : undefined
        }
        onMenuPress={!back && sidebar ? sidebar.openSidebar : undefined}
        rightSlot={rightSlot}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
        {children}
      </ScrollView>
    </View>
  );
}
