import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  useWindowDimensions,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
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
import { aiColors } from '@/theme/tokens';
import { useTheme, type Theme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

const MAX_INPUT_LENGTH = 500;
const SEND_COOLDOWN_MS = 1500;

function AiGradientFill({ id, isDark }: { id: string; isDark: boolean }) {
  const startColor = isDark ? aiColors.gradientStartDark : aiColors.gradientStartLight;
  const [size, setSize] = useState({ width: 0, height: 0 });
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0 && (width !== size.width || height !== size.height)) {
          setSize({ width, height });
        }
      }}
    >
      {size.width > 0 && size.height > 0 ? (
        <Svg
          width={size.width}
          height={size.height}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id={id} x1="0" y1="0.15" x2="1" y2="0.85">
              <Stop offset="0" stopColor={startColor} />
              <Stop offset="0.48" stopColor={aiColors.gradientMiddle} />
              <Stop offset="1" stopColor={aiColors.gradientEnd} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100" height="100" fill={`url(#${id})`} />
        </Svg>
      ) : null}
    </View>
  );
}

/**
 * Renders AI markdown cleanly (bold segments and tidy bullets) without showing raw ** or * markers.
 */
function FormattedAiText({
  text,
  textStyle,
  boldStyle,
  bulletStyle,
}: {
  text: string;
  textStyle: object;
  boldStyle: object;
  bulletStyle: object;
}) {
  const lines = text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line, idx, arr) => line.length > 0 || (idx > 0 && (arr[idx - 1]?.length ?? 0) > 0));

  const renderInline = (line: string) => {
    const cleaned = line.replace(/^#{1,4}\s+/, '');
    const segments = cleaned.split(/(\*\*[^*]+\*\*)/g);
    return segments.map((seg, idx) => {
      if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
        return (
          <Text key={idx} style={boldStyle}>
            {seg.slice(2, -2)}
          </Text>
        );
      }
      return <React.Fragment key={idx}>{seg.replace(/\*\*/g, '')}</React.Fragment>;
    });
  };

  return (
    <View style={formattedStyles.container}>
      {lines.map((rawLine, idx) => {
        if (!rawLine) return <View key={idx} style={formattedStyles.spacer} />;
        const bulletMatch = rawLine.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <View key={idx} style={formattedStyles.bulletRow}>
              <Text style={bulletStyle}>•</Text>
              <Text selectable style={[textStyle, formattedStyles.bulletText]}>
                {renderInline(bulletMatch[1] ?? '')}
              </Text>
            </View>
          );
        }
        return (
          <Text key={idx} selectable style={textStyle}>
            {renderInline(rawLine)}
          </Text>
        );
      })}
    </View>
  );
}

const formattedStyles = StyleSheet.create({
  container: {
    gap: 4,
  },
  spacer: {
    height: 4,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingLeft: 2,
  },
  bulletText: {
    flex: 1,
  },
});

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
 * Floating bottom-right gradient "Ask AI" pill button (matching the Admin Dashboard AI pill)
 * and modern compact popup chat sheet using the mobile app's theme tokens.
 */
export const AskAiOverlay = React.memo(function AskAiOverlay() {
  const theme = useTheme();
  const strings = useStrings();
  const insets = useSafeAreaInsets();
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const language = usePreferencesStore((s) => s.selectedLanguage);
  const isDark = theme.mode === 'dark';
  const styles = useMemo(() => createStyles(theme, insets.bottom), [theme, insets.bottom]);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const activeRequest = useRef<symbol | null>(null);
  const completedHistory = useRef<AiChatMessage[]>([]);
  const nextMessageId = useRef(0);
  const lastSendAtRef = useRef(0);
  const listRef = useRef<FlatList<AiChatMessage>>(null);

  // Draggable FAB position offset (relative to its default bottom-right anchor)
  const [fabSize, setFabSize] = useState({ width: 112, height: 42 });
  const fabX = useSharedValue(0);
  const fabY = useSharedValue(0);
  const dragStartX = useSharedValue(0);
  const dragStartY = useSharedValue(0);
  const minX = Math.min(theme.spacing.lg + fabSize.width + insets.left + 12 - winWidth, 0);
  const maxX = Math.max(theme.spacing.lg - insets.right - 12, 0);
  const minY = Math.min(insets.bottom + 76 + fabSize.height + insets.top + 12 - winHeight, 0);
  const maxY = 76 - 12;

  useEffect(() => {
    fabX.set((x) => Math.min(Math.max(x, minX), maxX));
    fabY.set((y) => Math.min(Math.max(y, minY), maxY));
  }, [fabX, fabY, minX, maxX, minY, maxY]);

  const fabPan = useMemo(() => Gesture.Pan()
    .minDistance(6)
    .onStart(() => {
      dragStartX.set(fabX.get());
      dragStartY.set(fabY.get());
    })
    .onUpdate(({ translationX, translationY }) => {
      fabX.set(Math.min(Math.max(dragStartX.get() + translationX, minX), maxX));
      fabY.set(Math.min(Math.max(dragStartY.get() + translationY, minY), maxY));
    }), [fabX, fabY, dragStartX, dragStartY, minX, maxX, minY, maxY]);

  const fabTransform = useAnimatedStyle(() => ({
    transform: [{ translateX: fabX.get() }, { translateY: fabY.get() }],
  }));

  const stopRequest = useCallback(() => {
    activeRequest.current = null;
    lastSendAtRef.current = 0;
    setSending(false);
  }, []);

  const resetChat = useCallback(() => {
    stopRequest();
    completedHistory.current = [];
    setMessages([]);
    setErrorMessage(null);
    setInput('');
  }, [stopRequest]);

  useEffect(() => {
    const unsubscribe = usePreferencesStore.subscribe((state, previous) => {
      if (state.selectedLanguage !== previous.selectedLanguage) resetChat();
    });
    return () => {
      unsubscribe();
      activeRequest.current = null;
    };
  }, [resetChat]);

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
          case 'app_check':
            return strings.ai.errorAppCheck;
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
      strings.ai.errorAppCheck,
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
    stopRequest();
    setOpen(false);
  }, [stopRequest]);

  const handleClear = useCallback(() => {
    haptics.selection();
    resetChat();
  }, [resetChat]);

  const handleSend = useCallback(
    async (overrideText?: string) => {
      const text = (overrideText ?? input).trim();
      if (!text || activeRequest.current) return;
      const now = Date.now();
      if (now - lastSendAtRef.current < SEND_COOLDOWN_MS) return;
      const request = Symbol();
      activeRequest.current = request;
      lastSendAtRef.current = now;

      haptics.selection();
      setErrorMessage(null);
      if (!overrideText) setInput('');

      const userMsg: AiChatMessage = {
        id: `user_${nextMessageId.current++}`,
        role: 'user',
        text,
        createdAt: now,
      };
      setMessages((prev) => [...prev, userMsg]);
      setSending(true);

      try {
        const replyText = await askTaprofindAi({
          question: text,
          history: completedHistory.current,
          language,
          guides: readCachedCatalogGuides(),
          departments: readCachedDepartments(),
        });
        if (activeRequest.current !== request) return;
        const assistantMsg: AiChatMessage = {
          id: `ai_${nextMessageId.current++}`,
          role: 'assistant',
          text: replyText,
          createdAt: Date.now(),
        };
        completedHistory.current = [...completedHistory.current, userMsg, assistantMsg];
        setMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        if (activeRequest.current === request) setErrorMessage(resolveErrorText(err));
      } finally {
        if (activeRequest.current === request) {
          activeRequest.current = null;
          setSending(false);
        }
      }
    },
    [input, language, resolveErrorText],
  );

  const canSend = input.trim().length > 0 && !sending;

  return (
    <>
      <View pointerEvents="box-none" style={styles.fabHost}>
        <GestureDetector gesture={fabPan}>
          <Animated.View
            onLayout={({ nativeEvent: { layout: { width, height } } }) => {
              if (width > 0 && height > 0) {
                setFabSize((size) => size.width === width && size.height === height ? size : { width, height });
              }
            }}
            style={[styles.fabPositioner, fabTransform]}
          >
            <Pressable
              onPress={handleOpen}
              accessibilityRole="button"
              accessibilityLabel={strings.ai.openA11y}
              style={({ pressed }) => [styles.fabPill, pressed && styles.pressed]}
            >
              <AiGradientFill id="taprofind-ai-fab-grad" isDark={isDark} />
              <View pointerEvents="none" style={styles.fabInnerHighlight} />
              <View style={styles.fabContent}>
                <Icon name="Sparkles" size={16} color={aiColors.foreground} strokeWidth={1.9} />
                <Text maxFontSizeMultiplier={1.2} style={styles.fabText}>
                  Ask AI
                </Text>
              </View>
            </Pressable>
          </Animated.View>
        </GestureDetector>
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
              {/* Modern Header */}
              <View style={styles.popupHeader}>
                <View style={styles.headerBadge}>
                  <AiGradientFill id="taprofind-ai-badge-grad" isDark={isDark} />
                  <Icon name="Sparkles" size={16} color={aiColors.foreground} strokeWidth={1.9} />
                </View>
                <View style={styles.headerCopy}>
                  <Text accessibilityRole="header" numberOfLines={1} style={styles.headerTitle}>
                    {strings.ai.title}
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
                          <Icon
                            name="Sparkles"
                            size={14}
                            color={theme.colors.actionPrimary}
                            strokeWidth={1.8}
                          />
                          <Text numberOfLines={2} style={styles.promptChipText}>
                            {prompt}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                }
                renderItem={({ item }) => {
                  const isUser = item.role === 'user';
                  return (
                    <View style={[styles.bubbleRow, isUser ? styles.userRow : styles.aiRow]}>
                      <View style={[styles.bubble, isUser ? styles.userBubble : styles.aiBubble]}>
                        {isUser ? (
                          <Text selectable style={styles.userBubbleText}>
                            {item.text}
                          </Text>
                        ) : (
                          <FormattedAiText
                            text={item.text}
                            textStyle={styles.aiBubbleText}
                            boldStyle={styles.aiBubbleBold}
                            bulletStyle={styles.aiBulletDot}
                          />
                        )}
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
                    <AiGradientFill id="taprofind-ai-send-grad" isDark={isDark} />
                    <Icon name="Send" size={16} color={aiColors.foreground} strokeWidth={2} />
                  </Pressable>
                </View>
                <Text style={styles.disclaimer}>{strings.ai.disclaimer}</Text>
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
    fabPositioner: {
      position: 'absolute',
      right: theme.spacing.lg,
      bottom: fabBottom,
    },
    fabPill: {
      overflow: 'hidden',
      backgroundColor: aiColors.gradientMiddle,
      borderRadius: theme.radius.pill,
      minHeight: 42,
      shadowColor: aiColors.gradientEnd,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.42,
      shadowRadius: 14,
      elevation: 8,
    },
    fabContent: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 7,
      paddingHorizontal: 18,
      paddingVertical: 10,
    },
    fabInnerHighlight: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      borderRadius: theme.radius.pill,
      borderWidth: 1,
      borderColor: aiColors.highlight,
    },
    fabText: {
      ...theme.typography.caption,
      fontSize: 13.5,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: aiColors.foreground,
      letterSpacing: 0.15,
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
      maxHeight: '80%',
    },
    popupCard: {
      backgroundColor: theme.colors.bgSurface,
      borderRadius: theme.radius.xl,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      overflow: 'hidden',
      minHeight: 400,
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
      paddingHorizontal: theme.spacing.md + 2,
      paddingVertical: theme.spacing.sm + 4,
      backgroundColor: theme.colors.bgSurface,
      borderBottomWidth: theme.border.hairline,
      borderBottomColor: theme.colors.borderSubtle,
    },
    headerBadge: {
      width: 34,
      height: 34,
      borderRadius: theme.radius.pill,
      overflow: 'hidden',
      backgroundColor: aiColors.gradientMiddle,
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
      fontSize: 15,
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    headerIconBtn: {
      width: 34,
      height: 34,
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
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.md,
      gap: theme.spacing.sm + 2,
    },
    welcomeWrap: {
      paddingVertical: theme.spacing.xs,
    },
    promptList: {
      gap: theme.spacing.xs + 2,
    },
    promptChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
      backgroundColor: theme.colors.bgSurface,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      borderRadius: theme.radius.lg,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.sm + 2,
      minHeight: 44,
    },
    promptChipText: {
      flex: 1,
      ...theme.typography.caption,
      fontFamily: theme.fontFamilies.headingMedium,
      color: theme.colors.textPrimary,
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
      maxWidth: '88%',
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
      ...theme.typography.caption,
      fontSize: 13.5,
      lineHeight: 19,
      color: theme.colors.textOnPrimary,
    },
    aiBubbleText: {
      ...theme.typography.caption,
      fontSize: 13.5,
      lineHeight: 20,
      color: theme.colors.textPrimary,
    },
    aiBubbleBold: {
      fontFamily: theme.fontFamilies.headingSemiBold,
      color: theme.colors.textPrimary,
    },
    aiBulletDot: {
      ...theme.typography.caption,
      fontSize: 13.5,
      lineHeight: 20,
      color: theme.colors.actionPrimary,
      fontFamily: theme.fontFamilies.headingSemiBold,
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
      marginHorizontal: theme.spacing.md,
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
      paddingBottom: theme.spacing.sm + 4,
      gap: 6,
      backgroundColor: theme.colors.bgSurface,
    },
    composerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing.sm,
    },
    composerInput: {
      flex: 1,
      minHeight: 42,
      maxHeight: 88,
      backgroundColor: theme.colors.bgField,
      borderWidth: theme.border.hairline,
      borderColor: theme.colors.borderSubtle,
      borderRadius: theme.radius.pill,
      paddingHorizontal: theme.spacing.md,
      paddingVertical: theme.spacing.xs + 3,
      ...theme.typography.caption,
      fontSize: 13.5,
      color: theme.colors.textPrimary,
    },
    sendBtn: {
      width: 42,
      height: 42,
      borderRadius: theme.radius.pill,
      overflow: 'hidden',
      backgroundColor: aiColors.gradientMiddle,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    disclaimer: {
      ...theme.typography.caption,
      color: theme.colors.textSecondary,
      marginTop: theme.spacing.xs,
    },
    sendBtnDisabled: {
      opacity: 0.4,
    },
    pressed: {
      opacity: 0.82,
    },
  });

  return styles;
}
