import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PUBLIC_CACHE_SCOPE } from '@/cache/persistentCache';
import { queryClient } from '@/cache/queryClient';
import { Icon } from '@/components/ui/Icon';
import { useStrings } from '@/content/useStrings';
import { DEFAULT_DEPARTMENT_METADATA } from '@/data/departmentDirectoryDefaults';
import type { CatalogEntry } from '@/domain/public';
import type { DepartmentSummary } from '@/hooks/useDepartments';
import {
  AiAssistantError,
  askTaprofindAi,
  type AiChatMessage,
} from '@/services/aiAssistant';
import { usePreferencesStore } from '@/store/preferences';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

const MAX_INPUT_LENGTH = 500;
const SEND_COOLDOWN_MS = 1500;

function readCachedCatalogGuides(): CatalogEntry[] {
  const entries = queryClient.getQueriesData<{
    pages?: { data?: { items?: CatalogEntry[] } }[];
  }>({
    queryKey: [PUBLIC_CACHE_SCOPE, 'catalog'],
  });
  const seen = new Set<string>();
  const guides: CatalogEntry[] = [];
  for (const [, data] of entries) {
    for (const page of data?.pages ?? []) {
      for (const item of page.data?.items ?? []) {
        if (!seen.has(item.catalogId)) {
          seen.add(item.catalogId);
          guides.push(item);
        }
      }
    }
  }
  return guides;
}

function readCachedDepartments(): DepartmentSummary[] {
  const cachedAgencies = queryClient.getQueryData<{
    data?: {
      id: string;
      name: { en: string; si: string; ta: string };
      website: string;
      hotline: string;
      email: string;
      hours: string;
      address?: { en: string; si: string; ta: string };
    }[];
  }>([PUBLIC_CACHE_SCOPE, 'agencies']);

  const byId = new Map<string, DepartmentSummary>();

  for (const [id, meta] of DEFAULT_DEPARTMENT_METADATA.entries()) {
    byId.set(id, {
      id,
      name: meta.name,
      website: meta.website,
      hotline: meta.hotline,
      email: meta.email,
      hours: '',
      address: meta.address,
      geo: null,
      mapsUrl: '',
      area: null,
      iconName: 'Building2',
      contacts: [],
      offices: [],
    });
  }

  for (const agency of cachedAgencies?.data ?? []) {
    const existing = byId.get(agency.id);
    byId.set(agency.id, {
      id: agency.id,
      name: agency.name.en || existing?.name || agency.id,
      website: agency.website || existing?.website || '',
      hotline: agency.hotline || existing?.hotline || '',
      email: agency.email || existing?.email || '',
      hours: agency.hours || existing?.hours || '',
      address: agency.address?.en || existing?.address || '',
      geo: null,
      mapsUrl: '',
      area: null,
      iconName: 'Building2',
      contacts: [],
      offices: [],
    });
  }

  return Array.from(byId.values());
}

/**
 * Floating bottom-right "Ask AI" pill button and compact popup chat sheet
 * powered by the dedicated taprofindai Firebase AI Logic project.
 */
export const AskAiOverlay = React.memo(function AskAiOverlay() {
  const theme = useTheme();
  const strings = useStrings();
  const insets = useSafeAreaInsets();
  const language = usePreferencesStore((s) => s.selectedLanguage);
  const styles = useMemo(() => createStyles(theme, insets.bottom), [theme, insets.bottom]);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const lastSendAtRef = useRef(0);
  const listRef = useRef<FlatList<AiChatMessage>>(null);

  const quickPrompts = useMemo(
    () => [strings.ai.prompt1, strings.ai.prompt2, strings.ai.prompt3],
    [strings.ai.prompt1, strings.ai.prompt2, strings.ai.prompt3],
  );

  const resolveErrorText = useCallback(
    (err: unknown): string => {
      if (err instanceof AiAssistantError) {
        switch (err.kind) {
          case 'not_configured':
          case 'not_enabled':
            return strings.ai.errorNotEnabled;
          case 'rate_limited':
            return strings.ai.errorRateLimited;
          case 'network':
          case 'timeout':
            return strings.ai.errorNetwork;
          case 'unknown':
          default:
            return strings.ai.errorGeneric;
        }
      }
      return strings.ai.errorGeneric;
    },
    [
      strings.ai.errorGeneric,
      strings.ai.errorNetwork,
      strings.ai.errorNotEnabled,
      strings.ai.errorRateLimited,
    ],
  );

  const handleOpen = useCallback(() => {
    haptics.selection();
    setOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    haptics.selection();
    setOpen(false);
  }, []);

  const handleClear = useCallback(() => {
    haptics.selection();
    setMessages([]);
    setErrorMessage(null);
  }, []);

  const handleSend = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? input).trim();
      if (!text || sending) return;
      const now = Date.now();
      if (now - lastSendAtRef.current < SEND_COOLDOWN_MS) return;
      lastSendAtRef.current = now;

      haptics.selection();
      setErrorMessage(null);
      if (!overrideText) setInput('');

      const userMsg: AiChatMessage = {
        id: `user_${now}`,
        role: 'user',
        text,
        createdAt: now,
      };
      const priorHistory = messages;
      setMessages((prev) => [...prev, userMsg]);
      setSending(true);

      try {
        const replyText = await askTaprofindAi({
          question: text,
          history: priorHistory,
          language,
          guides: readCachedCatalogGuides(),
          departments: readCachedDepartments(),
        });
        const assistantMsg: AiChatMessage = {
          id: `ai_${Date.now()}`,
          role: 'assistant',
          text: replyText,
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        setErrorMessage(resolveErrorText(err));
      } finally {
        setSending(false);
      }
    },
    [input, language, messages, resolveErrorText, sending],
  );

  const canSend = input.trim().length > 0 && !sending;

  return (
    <>
      <View pointerEvents="box-none" style={styles.fabHost}>
        <Pressable
          onPress={handleOpen}
          accessibilityRole="button"
          accessibilityLabel={strings.ai.openA11y}
          style={({ pressed }) => [styles.fabPill, pressed && styles.pressed]}
        >
          <Icon
            name="Sparkles"
            size={theme.sizes.iconMd}
            color={theme.colors.textOnPrimary}
            strokeWidth={2}
          />
          <Text maxFontSizeMultiplier={1.2} style={styles.fabText}>
            {strings.ai.fabLabel}
          </Text>
        </Pressable>
      </View>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={handleClose}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel={strings.ai.closeA11y}
            style={styles.backdropDismiss}
          />

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.popupAnchor}
          >
            <View style={styles.popupCard}>
              {/* Popup Header */}
              <View style={styles.popupHeader}>
                <View style={styles.headerBadge}>
                  <Icon
                    name="Sparkles"
                    size={theme.sizes.iconSm}
                    color={theme.colors.actionPrimary}
                    strokeWidth={2}
                  />
                </View>
                <View style={styles.headerCopy}>
                  <Text accessibilityRole="header" numberOfLines={1} style={styles.headerTitle}>
                    {strings.ai.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.headerSubtitle}>
                    {strings.ai.subtitle}
                  </Text>
                </View>
                {messages.length > 0 ? (
                  <Pressable
                    onPress={handleClear}
                    accessibilityRole="button"
                    accessibilityLabel={strings.ai.clearA11y}
                    style={({ pressed }) => [styles.headerIconBtn, pressed && styles.pressed]}
                  >
                    <Icon
                      name="RotateCw"
                      size={theme.sizes.iconSm}
                      color={theme.colors.textSecondary}
                    />
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={handleClose}
                  accessibilityRole="button"
                  accessibilityLabel={strings.ai.closeA11y}
                  style={({ pressed }) => [styles.headerIconBtn, pressed && styles.pressed]}
                >
                  <Icon name="Close" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
                </Pressable>
              </View>

              {/* Conversation Area */}
              <FlatList
                ref={listRef}
                data={messages}
                keyExtractor={(item) => item.id}
                style={styles.messageList}
                contentContainerStyle={styles.messageListContent}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                onContentSizeChange={() => {
                  if (messages.length > 0) {
                    listRef.current?.scrollToEnd({ animated: true });
                  }
                }}
                ListEmptyComponent={
                  <View style={styles.welcomeWrap}>
                    <Text style={styles.welcomeText}>{strings.ai.welcomeBody}</Text>
                    <View style={styles.promptList}>
                      {quickPrompts.map((prompt) => (
                        <Pressable
                          key={prompt}
                          onPress={() => {
                            void handleSend(prompt);
                          }}
                          accessibilityRole="button"
                          accessibilityLabel={prompt}
                          style={({ pressed }) => [styles.promptChip, pressed && styles.pressed]}
                        >
                          <Text style={styles.promptChipText}>{prompt}</Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                }
                renderItem={({ item }) => {
                  const isUser = item.role === 'user';
                  return (
                    <View style={[styles.bubbleRow, isUser ? styles.userRow : styles.aiRow]}>
                      <View
                        style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}
                      >
                        <Text
                          selectable
                          style={isUser ? styles.userBubbleText : styles.aiBubbleText}
                        >
                          {item.text}
                        </Text>
                      </View>
                    </View>
                  );
                }}
                ListFooterComponent={
                  sending ? (
                    <View style={[styles.bubbleRow, styles.aiRow]}>
                      <View style={[styles.bubble, styles.aiBubble, styles.thinkingBubble]}>
                        <ActivityIndicator size="small" color={theme.colors.actionPrimary} />
                        <Text style={styles.thinkingText}>{strings.ai.thinking}</Text>
                      </View>
                    </View>
                  ) : undefined
                }
              />

              {/* Error Banner */}
              {errorMessage ? (
                <View style={styles.errorBanner} accessibilityRole="alert">
                  <Icon
                    name="Alert"
                    size={theme.sizes.iconSm}
                    color={theme.colors.semanticDanger}
                  />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              {/* Composer */}
              <View style={styles.composerWrap}>
                <View style={styles.composerRow}>
                  <TextInput
                    value={input}
                    onChangeText={setInput}
                    placeholder={strings.ai.inputPlaceholder}
                    placeholderTextColor={theme.colors.textMuted}
                    keyboardAppearance={theme.mode}
                    maxLength={MAX_INPUT_LENGTH}
                    returnKeyType="send"
                    blurOnSubmit={false}
                    onSubmitEditing={() => {
                      void handleSend();
                    }}
                    accessibilityLabel={strings.ai.inputPlaceholder}
                    style={styles.composerInput}
                  />
                  <Pressable
                    onPress={() => {
                      void handleSend();
                    }}
                    disabled={!canSend}
                    accessibilityRole="button"
                    accessibilityLabel={strings.ai.sendA11y}
                    accessibilityState={{ disabled: !canSend }}
                    style={({ pressed }) => [
                      styles.sendBtn,
                      !canSend && styles.sendBtnDisabled,
                      pressed && canSend && styles.pressed,
                    ]}
                  >
                    <Icon
                      name="Send"
                      size={theme.sizes.iconSm}
                      color={theme.colors.textOnPrimary}
                      strokeWidth={2}
                    />
                  </Pressable>
                </View>
                <Text style={styles.disclaimerText}>{strings.ai.disclaimer}</Text>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </>
  );
});

function createStyles(theme: Theme, bottomInset: number) {
  const fabBottom = bottomInset + 76;

  const styles = StyleSheet.create({
    fabHost: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      zIndex: 20,
    },
    fabPill: {
      position: 'absolute',
      right: theme.spacing.lg,
      bottom: fabBottom,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.actionPrimary,
      borderRadius: theme.radius.pill,
      minHeight: theme.spacing.tapMin + 4,
      paddingHorizontal: theme.spacing.lg + 2,
      paddingVertical: theme.spacing.sm + 2,
      shadowColor: theme.colors.shadowColor,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.24,
      shadowRadius: 12,
      elevation: 6,
    },
    fabText: {
      ...theme.typography.bodyMedium,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textOnPrimary,
    },
    modalBackdrop: {
      flex: 1,
      backgroundColor: theme.colors.scrim,
      justifyContent: 'flex-end',
      alignItems: Platform.OS === 'web' ? 'flex-end' : 'center',
      paddingHorizontal: theme.spacing.md,
      paddingBottom: Math.max(bottomInset, theme.spacing.md) + theme.spacing.sm,
      paddingTop: theme.spacing['3xl'],
    },
    backdropDismiss: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
    },
    popupAnchor: {
      width: '100%',
      maxWidth: 420,
      maxHeight: '82%',
    },
    popupCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      overflow: 'hidden',
      minHeight: 420,
      maxHeight: '100%',
      shadowColor: theme.colors.shadowColor,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.25,
      shadowRadius: 20,
      elevation: 10,
    },
    popupHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      paddingHorizontal: theme.spacing.lg,
      paddingVertical: theme.spacing.md,
      borderBottomWidth: theme.border.hairline,
      borderBottomColor: theme.colors.borderSubtle,
    },
    headerBadge: {
      width: 36,
      height: 36,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.brandBlueTint9,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    headerCopy: {
      flex: 1,
      minWidth: 0,
    },
    headerTitle: {
      ...theme.typography.cardTitle,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    headerSubtitle: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
    },
    headerIconBtn: {
      width: theme.spacing.tapMin - 4,
      height: theme.spacing.tapMin - 4,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.bgField,
      alignItems: 'center',
      justifyContent: 'center',
    },
    messageList: {
      flexGrow: 1,
      flexShrink: 1,
    },
    messageListContent: {
      padding: theme.spacing.lg,
      gap: theme.spacing.sm,
    },
    welcomeWrap: {
      gap: theme.spacing.md,
      paddingVertical: theme.spacing.xs,
    },
    welcomeText: {
      ...theme.typography.body,
      color: theme.colors.textSecondary,
    },
    promptList: {
      gap: theme.spacing.sm,
    },
    promptChip: {
      backgroundColor: theme.colors.brandBlueTint6,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderAccent,
      borderRadius: theme.radius.md,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm + 2,
      minHeight: theme.spacing.tapMin,
      justifyContent: 'center',
    },
    promptChipText: {
      ...theme.typography.caption,
      fontFamily: theme.fontFamilies.headingMedium,
      color: theme.colors.textLink,
    },
    bubbleRow: {
      flexDirection: 'row',
      width: '100%',
    },
    userRow: {
      justifyContent: 'flex-end',
    },
    aiRow: {
      justifyContent: 'flex-start',
    },
    bubble: {
      maxWidth: '86%',
      borderRadius: theme.radius.lg,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm + 2,
    },
    userBubble: {
      backgroundColor: theme.colors.actionPrimary,
      borderBottomRightRadius: theme.radius.xs,
    },
    aiBubble: {
      backgroundColor: theme.colors.bgField,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      borderBottomLeftRadius: theme.radius.xs,
    },
    userBubbleText: {
      ...theme.typography.body,
      color: theme.colors.textOnPrimary,
    },
    aiBubbleText: {
      ...theme.typography.body,
      color: theme.colors.textPrimary,
    },
    thinkingBubble: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    thinkingText: {
      ...theme.typography.caption,
      color: theme.colors.textMuted,
    },
    errorBanner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: theme.spacing.xs,
      marginHorizontal: theme.spacing.lg,
      marginBottom: theme.spacing.sm,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      borderRadius: theme.radius.md,
      backgroundColor: theme.colors.semanticDangerBg,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.semanticDangerBorder,
    },
    errorText: {
      ...theme.typography.footer,
      color: theme.colors.semanticDanger,
      flex: 1,
    },
    composerWrap: {
      borderTopWidth: theme.border.hairline,
      borderTopColor: theme.colors.borderSubtle,
      paddingHorizontal: theme.spacing.md,
      paddingTop: theme.spacing.sm,
      paddingBottom: theme.spacing.md,
      gap: theme.spacing.xs,
      backgroundColor: theme.colors.bgSurface,
    },
    composerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    composerInput: {
      flex: 1,
      minHeight: theme.spacing.tapMin,
      maxHeight: 96,
      backgroundColor: theme.colors.bgField,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm,
      ...theme.typography.body,
      color: theme.colors.textPrimary,
    },
    sendBtn: {
      width: theme.spacing.tapMin,
      height: theme.spacing.tapMin,
      borderRadius: theme.radius.pill,
      backgroundColor: theme.colors.actionPrimary,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    sendBtnDisabled: {
      opacity: 0.45,
    },
    disclaimerText: {
      ...theme.typography.meta,
      color: theme.colors.textMuted,
      textAlign: 'center',
      paddingHorizontal: theme.spacing.xs,
    },
    pressed: {
      opacity: 0.78,
    },
  });
  return styles;
}
