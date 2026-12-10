import {
  LOCALE_NAMES,
  applyTranslatedPayloads,
  extractTranslatablePayload,
  getOtherLocales,
  type Guide,
  type LocaleCode,
  type TranslatableLocalePayload,
} from "@shared/index";
import { usesFirebase } from "./backendMode";

// Prefer full-strength Gemini Flash for accurate Sinhala & Sri Lankan Tamil;
// automatically fall back to Lite models only if a model is unavailable (404).
const TRANSLATION_MODELS = [
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
] as const;

const REQUEST_TIMEOUT_MS = 60_000;

const SYSTEM_INSTRUCTION = [
  "You are a senior official trilingual translator for Sri Lankan public citizen services (Taprofind), fluent in Sri Lankan English (British spelling), formal written Sinhala, and formal Sri Lankan Tamil.",
  "Your highest priority is meaning accuracy, natural official phrasing, and 100% fidelity to facts, conditions, numbers, dates, fees, and URLs.",
  "Never produce awkward word-for-word literal translations. Never omit clauses, conditions, warnings, or details from long sentences.",
  "Always return strict, valid JSON only, preserving every object key and structure exactly.",
].join(" ");

const SRI_LANKAN_GOV_GLOSSARY = [
  "Official Sri Lankan trilingual terminology (use these exact standard terms whenever they appear):",
  "- National Identity Card (NIC) | ජාතික හැඳුනුම්පත (NIC) | தேசிய அடையாள அட்டை (NIC)",
  "- Grama Niladhari (GN) | ග්‍රාම නිලධාරී | கிராம அலுவலர்",
  "- Divisional Secretariat | ප්‍රාදේශීය ලේකම් කාර්යාලය | பிரதேச செயலகம்",
  "- District Secretariat | දිස්ත්‍රික් ලේකම් කාර්යාලය | மாவட்ட செயலகம்",
  "- Department for Registration of Persons (DRP) | පුද්ගලයන් ලියාපදිංචි කිරීමේ දෙපාර්තමේන්තුව | ஆட்பதிவுத் திணைக்களம்",
  "- Department of Immigration and Emigration | ආගමන හා විගමන දෙපාර්තමේන්තුව | குடிவரவு மற்றும் குடியகல்வுத் திணைக்களம்",
  "- Department of Motor Traffic (DMT / RMV) | මෝටර් රථ ප්‍රවාහන දෙපාර්තමේන්තුව | மோட்டார் வாகனப் போக்குவரத்துத் திணைக்களம்",
  "- Registrar General's Department | රෙජිස්ට්‍රාර් ජනරාල් දෙපාර්තමේන්තුව | பதிவாளர் நாயகம் திணைக்களம்",
  "- Birth Certificate | උප්පැන්න සහතිකය | பிறப்புச் சான்றிதழ்",
  "- Marriage Certificate | විවාහ සහතිකය | திருமணச் சான்றிதழ்",
  "- Death Certificate | මරණ සහතිකය | இறப்புச் சான்றிதழ்",
  "- Police Clearance Report | පොලිස් නිෂ්කාශන වාර්තාව | பொலிஸ் நற்சான்றிதழ் அறிக்கை",
  "- Passport | විදේශ ගමන් බලපත්‍රය | கடவுச்சீட்டு",
  "- Driving Licence | රියදුරු බලපත්‍රය | சாரதி அனுமதிப்பத்திரம்",
  "- Affidavit | දිවුරුම් ප්‍රකාශය | சத்தியக்கடதாசி",
  "- Certified Copy | සහතික කළ පිටපත | சான்றுப்படுத்தப்பட்ட பிரதி",
  "- Justice of the Peace (JP) | සාමදාන විනිශ්චයකාර | சமாதான நீதவான்",
  "- One-Day Service | එක්දින සේවාව | ஒருநாள் சேவை",
  "- Normal Service | සාමාන්‍ය සේවාව | சாதாரண சேவை",
  "- Application Form | අයදුම්පත | விண்ணப்பப் படிவம்",
  "- Stamp Duty / Fee | මුද්දර ගාස්තුව / ගාස්තුව | முத்திரைக் கட்டணம் / கட்டணம்",
  "- Sri Lankan Citizen | ශ්‍රී ලාංකික පුරවැසියන් | இலங்கைப் பிரஜை",
].join("\n");

const TARGET_STYLE_GUIDE: Record<LocaleCode, string> = {
  "en-LK":
    "Use clear, natural, official Sri Lankan English (British spelling: licence, centre, cheque, programme). Translate meaning naturally rather than word-for-word from Sinhala/Tamil, keeping every detail, eligibility condition, and step instruction intact.",
  "si-LK":
    "Use clear, formal, standard written Sri Lankan government Sinhala (not casual spoken Sinhala and not awkward literal English phrasing). Use accurate Sinhala grammar, standard Unicode Sinhala, and polite official instructions (e.g., පුරවන්න, ඉදිරිපත් කරන්න, රැගෙන එන්න).",
  "ta-LK":
    "Use clear, formal Sri Lankan Tamil used in Sri Lankan government offices (strictly Sri Lankan Tamil — do NOT use Indian / Tamil Nadu administrative terms). Use natural polite official instructions (e.g., நிரப்பவும், சமர்ப்பிக்கவும், கொண்டு வரவும்).",
};

function extractJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start < 0 || end <= start) {
    throw new Error("AI returned an unexpected format. Please try again.");
  }
  const parsed: unknown = JSON.parse(candidate.slice(start, end + 1));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("AI returned an unexpected format. Please try again.");
  }
  return parsed as Record<string, unknown>;
}

function buildSingleTargetPrompt(params: {
  guide: Guide;
  sourceLocale: LocaleCode;
  targetLocale: LocaleCode;
  sourcePayload: TranslatableLocalePayload;
  englishBridge?: Record<string, unknown>;
}): string {
  const { guide, sourceLocale, targetLocale, sourcePayload, englishBridge } =
    params;
  const sourceName = LOCALE_NAMES[sourceLocale];
  const targetName = LOCALE_NAMES[targetLocale];

  const contextParts = [
    guide.service_name ? `Service: ${guide.service_name}` : "",
    guide.category ? `Category: ${guide.category}` : "",
    guide.type ? `Guide type: ${guide.type}` : "",
  ].filter(Boolean);

  const lines = [
    `Translate the citizen-service guide JSON below from ${sourceName} (${sourceLocale}) into ${targetName} (${targetLocale}).`,
    contextParts.length > 0 ? `Guide context: ${contextParts.join(" | ")}` : "",
    "",
    `Target language style (${targetName}):`,
    TARGET_STYLE_GUIDE[targetLocale],
    "",
    SRI_LANKAN_GOV_GLOSSARY,
    "",
    "Strict formatting & structure rules:",
    "1. Return ONLY a single valid JSON object matching the EXACT schema and keys of the source JSON (keep every step ID 'st_...', callout ID 'cal_...', cost ID 'cost_...', media asset key, and FAQ 'id' completely unchanged).",
    "2. Do NOT wrap the object inside a language-code key — return the translated fields directly at the top level (title, summary, eligibility, steps, faqs, common_mistakes, search_terms, callouts, cost_notes, media_alts).",
    "3. Keep all Markdown formatting (**bold**, *italic*, bullet lists '- ', numbered lists '1. ', links [text](https://...), '> [!INFO] '), URLs, phone numbers, codes/acronyms (NIC, RMV, DRP, GN, DS), and LKR currency amounts completely intact.",
    "4. Keep 'title' under 200 characters and 'summary' under 600 characters.",
    `5. For 'search_terms', provide natural ${targetName} search keywords that Sri Lankan citizens actually type when looking for this service.`,
    "6. Preserve every empty string or empty array/object as empty — do not invent content that is not in the source.",
    "7. Do not output any explanation, markdown fence, or extra keys outside the JSON object.",
    "",
    `Source JSON (${sourceName} / ${sourceLocale}):`,
    JSON.stringify(sourcePayload),
  ];

  if (englishBridge) {
    lines.push(
      "",
      `Verified English reference translation (use alongside the original ${sourceName} source to resolve any ambiguity while staying faithful to the original ${sourceName} meaning):`,
      JSON.stringify(englishBridge),
    );
  }

  return lines.filter((line) => line !== undefined).join("\n");
}

function getErrorStatus(error: unknown): number | null {
  if (typeof error !== "object" || error === null) return null;
  const custom = (error as { customErrorData?: { status?: unknown } })
    .customErrorData;
  if (typeof custom?.status === "number") return custom.status;
  return null;
}

function mapAiTranslationError(error: unknown): Error {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code ?? "")
      : "";
  const status = getErrorStatus(error);
  const msg = error instanceof Error ? error.message : String(error);

  if (code.includes("api-not-enabled") || msg.includes("api-not-enabled")) {
    return new Error(
      "Firebase AI Logic is not enabled yet. Open Firebase Console → Build → AI Logic → Enable Gemini Developer API.",
    );
  }
  if (
    status === 429 ||
    code.includes("resource-exhausted") ||
    msg.includes("429") ||
    msg.toLowerCase().includes("quota")
  ) {
    return new Error(
      "Free AI translation limit reached for now. Please wait a minute and try again.",
    );
  }
  if (status === 401) {
    return new Error(
      "Firebase App Check could not verify this browser (401). Disable any ad blocker for Google reCAPTCHA, refresh the page, and try again.",
    );
  }
  if (status === 403) {
    return new Error(
      "Firebase AI blocked this request (403). Check that AI Logic is enabled and App Check is not blocking unverified requests.",
    );
  }
  if (status === 404) {
    return new Error(
      "The selected AI model is unavailable right now. Please try again later.",
    );
  }
  if (msg.toLowerCase().includes("timeout") || msg.includes("aborted")) {
    return new Error(
      "AI translation took too long. Please check your connection and try again.",
    );
  }
  if (
    status === null &&
    (msg.toLowerCase().includes("network") ||
      msg.toLowerCase().includes("failed to fetch"))
  ) {
    return new Error(
      "Could not reach Firebase AI. Check your internet connection and try again.",
    );
  }
  return error instanceof Error
    ? error
    : new Error("AI translation failed. Please try again.");
}

async function generateWithTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error("Request timeout")), timeoutMs);
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

type AIInstance = Awaited<
  ReturnType<typeof import("firebase/ai")["getAI"]>
>;

async function runSingleTranslation(
  ai: AIInstance,
  getGenerativeModel: typeof import("firebase/ai")["getGenerativeModel"],
  prompt: string,
  targetLocale: LocaleCode,
  preferredModel?: string,
): Promise<{ data: Record<string, unknown>; modelUsed: string }> {
  const modelsToTry = preferredModel
    ? [
        preferredModel,
        ...TRANSLATION_MODELS.filter((m) => m !== preferredModel),
      ]
    : [...TRANSLATION_MODELS];

  let lastError: unknown;
  for (const modelName of modelsToTry) {
    const model = getGenerativeModel(ai, {
      model: modelName,
      systemInstruction: SYSTEM_INSTRUCTION,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await generateWithTimeout(
          model.generateContent(prompt),
          REQUEST_TIMEOUT_MS,
        );
        const rawText = response.response.text();
        const parsedObj = extractJsonObject(rawText);
        // Handle edge case where model still wraps result under the locale key
        const unwrapped =
          parsedObj[targetLocale] &&
          typeof parsedObj[targetLocale] === "object" &&
          !Array.isArray(parsedObj[targetLocale])
            ? (parsedObj[targetLocale] as Record<string, unknown>)
            : parsedObj;
        return { data: unwrapped, modelUsed: modelName };
      } catch (err) {
        lastError = err;
        const status = getErrorStatus(err);
        // If this model returns 404 (deprecated/unavailable), try the next fallback model
        if (status === 404) {
          break;
        }
        const mapped = mapAiTranslationError(err);
        const retryable =
          attempt === 0 &&
          status !== 403 &&
          status !== 429 &&
          !mapped.message.includes("not enabled") &&
          !mapped.message.includes("limit reached");
        if (!retryable) {
          throw mapped;
        }
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }
  }

  throw mapAiTranslationError(lastError);
}

export async function translateGuideWithFirebaseAI(
  guide: Guide,
  sourceLocale: LocaleCode,
): Promise<{ guide: Guide; targets: [LocaleCode, LocaleCode] }> {
  if (!usesFirebase) {
    throw new Error(
      "AI Translate uses Firebase AI Logic and works on the Firebase deployment.",
    );
  }

  const targets = getOtherLocales(sourceLocale);
  const sourcePayload = extractTranslatablePayload(guide, sourceLocale);

  const [{ app }, { getAI, getGenerativeModel, GoogleAIBackend }] =
    await Promise.all([import("./firebase"), import("firebase/ai")]);

  const ai = getAI(app, { backend: new GoogleAIBackend() });

  const translatedByLocale: Partial<Record<LocaleCode, unknown>> = {};

  if (sourceLocale === "en-LK") {
    // Translate English -> Sinhala and English -> Sri Lankan Tamil in parallel
    // so each call focuses 100% on one language without cross-language drift.
    const siPrompt = buildSingleTargetPrompt({
      guide,
      sourceLocale,
      targetLocale: "si-LK",
      sourcePayload,
    });
    const taPrompt = buildSingleTargetPrompt({
      guide,
      sourceLocale,
      targetLocale: "ta-LK",
      sourcePayload,
    });
    const [siRes, taRes] = await Promise.all([
      runSingleTranslation(ai, getGenerativeModel, siPrompt, "si-LK"),
      runSingleTranslation(ai, getGenerativeModel, taPrompt, "ta-LK"),
    ]);
    translatedByLocale["si-LK"] = siRes.data;
    translatedByLocale["ta-LK"] = taRes.data;
  } else {
    // 2-step bridge for Sinhala <-> Tamil:
    // Step 1: Translate source (Sinhala or Tamil) -> accurate English first.
    // Step 2: Translate into the remaining language using BOTH the original source
    //         AND the clean English translation side-by-side.
    const otherLocalTarget: LocaleCode =
      sourceLocale === "si-LK" ? "ta-LK" : "si-LK";

    const enPrompt = buildSingleTargetPrompt({
      guide,
      sourceLocale,
      targetLocale: "en-LK",
      sourcePayload,
    });
    const enRes = await runSingleTranslation(
      ai,
      getGenerativeModel,
      enPrompt,
      "en-LK",
    );
    translatedByLocale["en-LK"] = enRes.data;

    const secondPrompt = buildSingleTargetPrompt({
      guide,
      sourceLocale,
      targetLocale: otherLocalTarget,
      sourcePayload,
      englishBridge: enRes.data,
    });
    const secondRes = await runSingleTranslation(
      ai,
      getGenerativeModel,
      secondPrompt,
      otherLocalTarget,
      enRes.modelUsed,
    );
    translatedByLocale[otherLocalTarget] = secondRes.data;
  }

  const merged = applyTranslatedPayloads(
    guide,
    sourceLocale,
    translatedByLocale,
  );
  return { guide: merged, targets };
}
