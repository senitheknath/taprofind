import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { useTheme } from '@/theme/useTheme';
import { haptics } from '@/utils/haptics';

const MAX_INPUT_LENGTH = 500;
const SEND_COOLDOWN_MS = 1500;

function FormattedAiText({ text, color }: { text: string; color: string }) {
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
          <strong key={idx} className="font-semibold">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{seg.replace(/\*\*/g, '')}</React.Fragment>;
    });
  };

  return (
    <div className="flex flex-col gap-1 text-[14px] leading-5" style={{ color }}>
      {lines.map((rawLine, idx) => {
        if (!rawLine) return <div key={idx} className="h-1" />;
        const bulletMatch = rawLine.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-0.5">
              <span className="font-bold text-[#1b79eb]">•</span>
              <span className="flex-1">{renderInline(bulletMatch[1] ?? '')}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInline(rawLine)}</p>;
      })}
    </div>
  );
}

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

export const AskAiOverlay = React.memo(function AskAiOverlay() {
  const theme = useTheme();
  const strings = useStrings();
  const language = usePreferencesStore((s) => s.selectedLanguage);
  const isDark = theme.mode === 'dark';

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const lastSendAtRef = useRef(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevLanguageRef = useRef(language);

  useEffect(() => {
    if (prevLanguageRef.current !== language) {
      prevLanguageRef.current = language;
      setMessages([]);
      setErrorMessage(null);
      setInput('');
    }
  }, [language]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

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
  const aiGradient = isDark
    ? 'linear-gradient(125deg, #9ca0e6 0%, #6e8ae6 48%, #1b79eb 100%)'
    : 'linear-gradient(125deg, #a8abe8 0%, #6e8ae6 48%, #1b79eb 100%)';

  return (
    <>
      <button
        type="button"
        onClick={() => {
          haptics.selection();
          setOpen(true);
        }}
        aria-label={strings.ai.openA11y}
        className="fixed right-4 bottom-[76px] z-40 inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-white/30 px-5 py-2.5 text-[13.5px] font-semibold whitespace-nowrap text-white shadow-lg transition-transform duration-150 hover:scale-[1.03] active:scale-[0.97] sm:right-6 sm:bottom-[84px]"
        style={{
          background: aiGradient,
          boxShadow: '0 8px 20px rgba(27, 121, 235, 0.38)',
        }}
      >
        <Icon name="Sparkles" size={16} color="#FFFFFF" strokeWidth={1.9} />
        <span>Ask AI</span>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-end sm:justify-end sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={strings.ai.title}
        >
          <div
            className="fixed inset-0"
            style={{ backgroundColor: theme.colors.scrim }}
            onClick={() => setOpen(false)}
          />

          <div
            className="animate-fade-slide-up relative z-10 flex h-[76vh] max-h-[600px] w-full max-w-[420px] flex-col overflow-hidden rounded-3xl border shadow-2xl"
            style={{
              backgroundColor: theme.colors.bgSurface,
              borderColor: theme.colors.borderSubtle,
            }}
          >
            {/* Header */}
            <div
              className="flex items-center gap-2.5 border-b px-4 py-3"
              style={{ borderColor: theme.colors.borderSubtle }}
            >
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={{ background: aiGradient }}
              >
                <Icon name="Sparkles" size={16} color="#FFFFFF" strokeWidth={1.9} />
              </div>
              <h2
                className="min-w-0 flex-1 truncate text-[15px] font-semibold"
                style={{ color: theme.colors.textPrimary }}
              >
                {strings.ai.title}
              </h2>
              {messages.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    haptics.selection();
                    setMessages([]);
                    setErrorMessage(null);
                  }}
                  aria-label={strings.ai.clearA11y}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-75"
                  style={{ backgroundColor: theme.colors.bgField }}
                >
                  <Icon name="RotateCw" size={theme.sizes.iconSm} color={theme.colors.textSecondary} />
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={strings.ai.closeA11y}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-75"
                style={{ backgroundColor: theme.colors.bgField }}
              >
                <Icon name="Close" size={theme.sizes.iconMd} color={theme.colors.textPrimary} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-3.5">
              {messages.length === 0 ? (
                <div className="flex flex-col gap-2 py-1">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void handleSend(prompt)}
                      className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-[13px] font-medium transition-opacity hover:opacity-80"
                      style={{
                        backgroundColor: theme.colors.bgSurface,
                        borderColor: theme.colors.borderSubtle,
                        color: theme.colors.textPrimary,
                      }}
                    >
                      <Icon name="Sparkles" size={14} color={theme.colors.actionPrimary} />
                      <span className="line-clamp-2 flex-1">{prompt}</span>
                    </button>
                  ))}
                </div>
              ) : (
                messages.map((item) => {
                  const isUser = item.role === 'user';
                  return (
                    <div
                      key={item.id}
                      className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                          isUser ? 'rounded-br-sm' : 'rounded-bl-sm'
                        }`}
                        style={{
                          backgroundColor: isUser
                            ? theme.colors.actionPrimary
                            : theme.colors.bgInset,
                          color: isUser ? theme.colors.textOnPrimary : theme.colors.textPrimary,
                        }}
                      >
                        {isUser ? (
                          <p className="text-[14px] leading-5">{item.text}</p>
                        ) : (
                          <FormattedAiText text={item.text} color={theme.colors.textPrimary} />
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {sending ? (
                <div className="flex justify-start">
                  <div
                    className="flex items-center gap-2 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-[13px]"
                    style={{
                      backgroundColor: theme.colors.bgInset,
                      color: theme.colors.textSecondary,
                    }}
                  >
                    <span
                      className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
                      style={{ color: theme.colors.actionPrimary }}
                    />
                    <span>{strings.ai.thinking}</span>
                  </div>
                </div>
              ) : null}
              <div ref={messagesEndRef} />
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="mx-3.5 mb-2 flex items-center gap-2 rounded-xl border px-3 py-2 text-xs"
                style={{
                  backgroundColor: theme.colors.semanticDangerBg,
                  borderColor: theme.colors.semanticDangerBorder,
                  color: theme.colors.semanticDanger,
                }}
              >
                <Icon name="Alert" size={14} color={theme.colors.semanticDanger} />
                <span className="flex-1">{errorMessage}</span>
              </div>
            ) : null}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="border-t p-3"
              style={{ borderColor: theme.colors.borderSubtle }}
            >
              <div
                className="flex items-center gap-2 rounded-full border py-1 pr-1.5 pl-4"
                style={{
                  backgroundColor: theme.colors.bgField,
                  borderColor: theme.colors.borderSubtle,
                }}
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  maxLength={MAX_INPUT_LENGTH}
                  placeholder={strings.ai.inputPlaceholder}
                  aria-label={strings.ai.inputPlaceholder}
                  className="min-h-[38px] flex-1 bg-transparent text-[14px] outline-none"
                  style={{ color: theme.colors.textPrimary }}
                />
                <button
                  type="submit"
                  disabled={!canSend}
                  aria-label={strings.ai.sendA11y}
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ background: aiGradient }}
                >
                  <Icon name="Send" size={16} color="#FFFFFF" strokeWidth={2} />
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
});
