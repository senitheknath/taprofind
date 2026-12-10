import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { env } from '@/config/env';
import type { CatalogEntry } from '@/domain/public';
import type { LanguageCode } from '@/domain/types';
import type { DepartmentSummary } from '@/hooks/useDepartments';

export const AI_FIREBASE_APP_NAME = 'taprofind-ai';
const AI_MODELS = [
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
] as const;
const MAX_HISTORY_TURNS = 8;
const REQUEST_TIMEOUT_MS = 25_000;
const MAX_OUTPUT_TOKENS = 280;

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: number;
}

export type AiErrorKind =
  | 'not_configured'
  | 'not_enabled'
  | 'rate_limited'
  | 'timeout'
  | 'network'
  | 'unknown';

export class AiAssistantError extends Error {
  readonly kind: AiErrorKind;

  constructor(kind: AiErrorKind, message: string) {
    super(message);
    this.name = 'AiAssistantError';
    this.kind = kind;
  }
}

export function isAiAssistantConfigured(): boolean {
  return Boolean(env.aiProjectId && env.aiApiKey && env.aiAppId);
}

function getAiFirebaseApp(): FirebaseApp {
  if (!isAiAssistantConfigured()) {
    throw new AiAssistantError(
      'not_configured',
      'Taprofind AI Firebase configuration is missing.',
    );
  }
  const existing = getApps().find((candidate) => candidate.name === AI_FIREBASE_APP_NAME);
  if (existing) return existing;

  return initializeApp(
    {
      apiKey: env.aiApiKey,
      projectId: env.aiProjectId,
      appId: env.aiAppId,
      messagingSenderId: env.aiMessagingSenderId || undefined,
      storageBucket: env.aiStorageBucket || undefined,
    },
    AI_FIREBASE_APP_NAME,
  );
}

function languageName(language: LanguageCode): string {
  switch (language) {
    case 'si':
      return 'Sinhala (සිංහල)';
    case 'ta':
      return 'Sri Lankan Tamil (தமிழ்)';
    case 'en':
    default:
      return 'Sri Lankan English';
  }
}

function buildSystemInstruction(language: LanguageCode): string {
  return [
    'You are Taprofind AI, a concise Sri Lankan public citizen services assistant.',
    `Reply clearly in ${languageName(language)} unless the user explicitly writes in another language.`,
    'Keep every reply very short and scannable for a mobile screen: at most 1 brief opening line followed by 3 to 5 short bullet points (each bullet under 15 words).',
    'Never write long paragraphs or multi-section essays. Only include the most essential steps, documents, or hotline.',
    'Use the provided Taprofind cached guide and department context when relevant; never invent phone numbers, fees, or URLs.',
    'If unsure about an exact current fee or deadline, briefly advise confirming with the official department.',
  ].join(' ');
}

function scoreMatch(haystack: string, tokens: string[]): number {
  const lower = haystack.toLowerCase();
  let score = 0;
  for (const token of tokens) {
    if (lower.includes(token)) score += 1;
  }
  return score;
}

/**
 * Builds a compact local RAG context snippet from already-cached Taprofind guides
 * and departments so AI answers stay accurate with zero extra Firestore reads.
 */
export function buildLocalCitizenContext(
  question: string,
  guides: CatalogEntry[],
  departments: DepartmentSummary[],
): string {
  const tokens = question
    .normalize('NFC')
    .toLowerCase()
    .split(/\s+/)
    .map((part) => part.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter((part) => part.length >= 2)
    .slice(0, 8);

  if (tokens.length === 0) return '';

  const matchedGuides = guides
    .map((guide) => ({
      guide,
      score: scoreMatch(
        `${guide.title} ${guide.summary} ${guide.agencyName} ${guide.categoryId}`,
        tokens,
      ),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ guide }) => {
      const bits = [
        `Guide: ${guide.title}`,
        guide.agencyName ? `Department: ${guide.agencyName}` : '',
        guide.summary ? `Summary: ${guide.summary}` : '',
        guide.sourceUrl ? `Official site: ${guide.sourceUrl}` : '',
      ].filter(Boolean);
      return bits.join(' | ');
    });

  const matchedDepartments = departments
    .map((dept) => {
      const contactLines = dept.contacts
        .slice(0, 3)
        .map((c) => `${c.label}: ${c.value}`)
        .join(', ');
      const haystack = `${dept.name} ${dept.address} ${dept.hotline} ${contactLines}`;
      return { dept, contactLines, score: scoreMatch(haystack, tokens) };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ dept, contactLines }) => {
      const bits = [
        `Department: ${dept.name}`,
        dept.hotline ? `Hotline: ${dept.hotline}` : '',
        dept.address ? `Address: ${dept.address}` : '',
        dept.hours ? `Hours: ${dept.hours}` : '',
        dept.website ? `Website: ${dept.website}` : '',
        contactLines ? `Contacts: ${contactLines}` : '',
      ].filter(Boolean);
      return bits.join(' | ');
    });

  const lines = [...matchedGuides, ...matchedDepartments];
  return lines.length > 0 ? lines.join('\n') : '';
}

function classifyAiError(err: unknown): AiAssistantError {
  if (import.meta.env.DEV) {
    console.warn('[Taprofind AI]', err);
  }
  if (err instanceof AiAssistantError) return err;
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('timeout') || lower.includes('aborted')) {
    return new AiAssistantError('timeout', raw);
  }
  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return new AiAssistantError('rate_limited', raw);
  }
  if (
    lower.includes('api-not-enabled') ||
    lower.includes('has not been used') ||
    lower.includes('permission_denied') ||
    lower.includes('403')
  ) {
    return new AiAssistantError('not_enabled', raw);
  }
  if (
    lower.includes('network') ||
    lower.includes('failed to fetch') ||
    lower.includes('offline')
  ) {
    return new AiAssistantError('network', raw);
  }
  return new AiAssistantError('unknown', raw);
}

function isModelUnavailableError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return msg.includes('404') || msg.includes('not found') || msg.includes('not supported');
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new AiAssistantError('timeout', 'AI request timed out.'));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function askTaprofindAi(params: {
  question: string;
  history: AiChatMessage[];
  language: LanguageCode;
  guides?: CatalogEntry[];
  departments?: DepartmentSummary[];
}): Promise<string> {
  const cleanedQuestion = params.question.trim();
  if (!cleanedQuestion) {
    throw new AiAssistantError('unknown', 'Empty question.');
  }

  const aiApp = getAiFirebaseApp();
  const ai = getAI(aiApp, { backend: new GoogleAIBackend() });

  const trimmedHistory = params.history
    .slice(-MAX_HISTORY_TURNS)
    .map((msg) => ({
      role: msg.role === 'assistant' ? ('model' as const) : ('user' as const),
      parts: [{ type: 'text' as const, text: msg.text }],
    }));

  const contextSnippet = buildLocalCitizenContext(
    cleanedQuestion,
    params.guides ?? [],
    params.departments ?? [],
  );

  const userPrompt = contextSnippet
    ? `Taprofind verified local reference:\n${contextSnippet}\n\nCitizen question:\n${cleanedQuestion}`
    : cleanedQuestion;

  let lastError: unknown = null;

  for (const modelName of AI_MODELS) {
    try {
      const model = getGenerativeModel(ai, {
        model: modelName,
        systemInstruction: buildSystemInstruction(params.language),
        generationConfig: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          temperature: 0.35,
        },
      });
      const chat = model.startChat({ history: trimmedHistory });
      const result = await withTimeout(chat.sendMessage(userPrompt), REQUEST_TIMEOUT_MS);
      const reply = result.response.text().trim();
      if (reply) return reply;
    } catch (err) {
      lastError = err;
      if (isModelUnavailableError(err)) {
        continue;
      }
      throw classifyAiError(err);
    }
  }

  throw classifyAiError(lastError ?? new Error('No response returned by AI model.'));
}
