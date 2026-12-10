import { GuideMediaImage } from "@/components/common/GuideMediaImage";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Bookmark,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Flag,
  Info,
  Mail,
  MapPin,
  Phone,
  RotateCw,
  Share2,
  Shield,
} from "lucide-react";
import {
  formatCurrency,
  formatDurationRange,
  isSafeHttpUrl,
  type Agency,
  type Contact,
  type Guide,
  type GuideIndexItem,
  type LocaleCode,
  type RequiredDocument,
  type SourceRef,
} from "@shared/index";
import { MarkdownView } from "@/utils/MarkdownView";
import {
  formatStandardDate,
  localeCodeToUiLang,
  translate,
  type TranslationKey,
} from "@/i18n/translations";

interface CitizenGuideViewProps {
  guide: Guide;
  locale: LocaleCode;
  contacts: Contact[];
  agencies: Agency[];
  documents: RequiredDocument[];
  sources: SourceRef[];
  relatedGuides?: GuideIndexItem[];
  viewport?: "phone" | "desktop";
}

function shortLang(locale: LocaleCode): "en" | "si" | "ta" {
  return locale === "si-LK" ? "si" : locale === "ta-LK" ? "ta" : "en";
}

function pickLocalized(
  obj: { en: string; si: string; ta: string } | undefined,
  locale: LocaleCode,
): { text: string; isFallback: boolean } {
  if (!obj) return { text: "", isFallback: false };
  const key = shortLang(locale);
  const direct = obj[key]?.trim();
  if (direct) return { text: direct, isFallback: false };
  return {
    text: obj.en || "",
    isFallback: locale !== "en-LK" && Boolean(obj.en),
  };
}

function FallbackBadge({ show, label }: { show: boolean; label: string }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 inline-flex items-center rounded-full bg-[var(--cz-warning-bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--cz-warning)]">
      {label}
    </span>
  );
}

function resolveContactMapsHref(ct: Contact, addressText: string): string | null {
  if (ct.maps_url) return ct.maps_url;
  if (ct.geo) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${ct.geo.lat},${ct.geo.lng}`,
    )}`;
  }
  if (addressText) {
    const query = /sri lanka|united kingdom/i.test(addressText)
      ? addressText
      : `${addressText}, Sri Lanka`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }
  return null;
}

export function CitizenGuideView({
  guide,
  locale,
  contacts,
  agencies,
  documents,
  sources,
  relatedGuides = [],
  viewport = "phone",
}: CitizenGuideViewProps) {
  const [savedPreview, setSavedPreview] = useState(false);
  const [collapsedSteps, setCollapsedSteps] = useState<Record<string, boolean>>(
    {},
  );
  const [openFaqs, setOpenFaqs] = useState<Record<number, boolean>>({});

  const uiLang = localeCodeToUiLang(locale);
  const tCitizen = (
    key: TranslationKey,
    vars?: Record<string, string | number>,
  ) => translate(uiLang, key, vars);

  const ui = {
    guideLabel: tCitizen("citizen.guideLabel"),
    saveGuide: tCitizen("citizen.saveGuide"),
    saved: tCitizen("citizen.saved"),
    share: tCitizen("citizen.share"),
    openOfficial: tCitizen("citizen.openOfficialSite"),
    officialConfirmed: tCitizen("citizen.officialConfirmed"),
    needsReview: tCitizen("citizen.needsReview"),
    unverifiedSource: tCitizen("citizen.unverifiedSource"),
    confirmOfficialNotice: tCitizen("citizen.confirmOfficialNotice"),
    infoOnlyNotice: tCitizen("citizen.infoOnlyNotice"),
    estTime: tCitizen("citizen.estTime"),
    verified: tCitizen("citizen.verified"),
    whoCanApply: tCitizen("citizen.whoCanApply"),
    expectedOutcome: tCitizen("citizen.expectedOutcome"),
    requiredDocs: tCitizen("citizen.requiredDocs"),
    stepsTitle: tCitizen("citizen.stepsTitle"),
    feesTitle: tCitizen("citizen.feesTitle"),
    contactsTitle: tCitizen("citizen.contactsTitle"),
    faqTitle: tCitizen("citizen.faqTitle"),
    relatedTitle: tCitizen("citizen.relatedTitle"),
    sourcesTitle: tCitizen("citizen.sourcesTitle"),
    enFallback: tCitizen("citizen.enFallback"),
    reportIssue: tCitizen("citizen.reportIssue"),
    refresh: tCitizen("citizen.refresh"),
    openInMaps: tCitizen("contacts.openInMaps"),
  };

  const enLoc = guide.locales["en-LK"];
  const curLoc = guide.locales[locale];
  const langClass =
    locale === "si-LK" ? "lang-si" : locale === "ta-LK" ? "lang-ta" : "";

  const pickField = (curVal: string | undefined, enVal: string | undefined) => {
    const trimmed = (curVal ?? "").trim();
    if (trimmed) return { text: trimmed, isFallback: false };
    return {
      text: (enVal ?? "").trim(),
      isFallback: locale !== "en-LK" && Boolean((enVal ?? "").trim()),
    };
  };

  const titleRes = pickField(curLoc.title, enLoc.title);
  const summaryRes = pickField(curLoc.summary, enLoc.summary);
  const eligibilityList =
    curLoc.eligibility.length > 0
      ? { items: curLoc.eligibility, isFallback: false }
      : {
          items: enLoc.eligibility,
          isFallback: locale !== "en-LK" && enLoc.eligibility.length > 0,
        };

  const contactById = useMemo(
    () => new Map(contacts.map((c) => [c.id, c])),
    [contacts],
  );
  const agencyById = useMemo(
    () => new Map(agencies.map((a) => [a.id, a])),
    [agencies],
  );
  const docById = useMemo(
    () => new Map(documents.map((d) => [d.id, d])),
    [documents],
  );
  const sourceById = useMemo(
    () => new Map(sources.map((s) => [s.id, s])),
    [sources],
  );

  const sortedSteps = useMemo(
    () => [...guide.steps].sort((a, b) => a.order - b.order),
    [guide.steps],
  );

  const primaryOfficialLink = useMemo(() => {
    const firstStepLink = sortedSteps.find(
      (s) => s.link && isSafeHttpUrl(s.link.url),
    )?.link?.url;
    if (firstStepLink) return firstStepLink;
    for (const srcId of guide.sources) {
      const src = sourceById.get(srcId);
      if (src && isSafeHttpUrl(src.url)) return src.url;
    }
    return null;
  }, [guide.sources, sortedSteps, sourceById]);

  const guideContacts = (guide.contact_ids ?? [])
    .map((id) => contactById.get(id))
    .filter((c): c is Contact => Boolean(c));

  const faqs =
    curLoc.faqs.length > 0
      ? { items: curLoc.faqs, isFallback: false }
      : {
          items: enLoc.faqs,
          isFallback: locale !== "en-LK" && enLoc.faqs.length > 0,
        };

  const commonMistakesList =
    curLoc.common_mistakes.length > 0
      ? { items: curLoc.common_mistakes, isFallback: false }
      : {
          items: enLoc.common_mistakes,
          isFallback: locale !== "en-LK" && enLoc.common_mistakes.length > 0,
        };

  const primaryAgency = guide.agency_ids[0]
    ? agencyById.get(guide.agency_ids[0])
    : undefined;
  const primaryAgencyName = pickLocalized(primaryAgency?.name, locale);

  const lifecycleMeta = guide.lifecycle as Guide["lifecycle"] & {
    confidence?: "official_confirmed" | "secondary_source" | "unverified";
    last_verified?: string;
  };
  const confidence = lifecycleMeta.confidence ?? "unverified";
  const isConfirmed = confidence === "official_confirmed";
  const confidenceLabel =
    confidence === "official_confirmed"
      ? ui.officialConfirmed
      : confidence === "secondary_source"
        ? ui.needsReview
        : ui.unverifiedSource;

  const processingText = guide.processing_time
    ? formatDurationRange(guide.processing_time, locale)
    : "";
  const verifiedDate = lifecycleMeta.last_verified
    ? formatStandardDate(lifecycleMeta.last_verified)
    : "";

  const isDesktop = viewport === "desktop";

  return (
    <div
      className={`min-h-full bg-[var(--cz-bg-canvas)] text-[var(--cz-text-body)] ${langClass}`}
      lang={locale}
    >
      {/* Exact Citizen App Top Navigation Header (AppHeader + Share + Save guide pill) */}
      <header className="sticky top-0 z-10 border-b border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)]">
        <div
          className={`flex items-center gap-2.5 px-4 py-2.5 ${
            isDesktop ? "mx-auto max-w-[760px] px-6" : ""
          }`}
        >
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--cz-bg-field)] text-[var(--cz-text-primary)]"
          >
            <ChevronLeft size={20} strokeWidth={2} />
          </span>

          <div className="min-w-0 flex-1">
            <div className="line-clamp-2 text-[15px] font-semibold leading-tight text-[var(--cz-text-primary)]">
              {primaryAgencyName.text || tCitizen("app.name")}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span
              aria-label={ui.share}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--cz-bg-field)] text-[var(--cz-text-primary)]"
            >
              <Share2 size={17} strokeWidth={1.9} />
            </span>
            <button
              type="button"
              onClick={() => setSavedPreview((prev) => !prev)}
              aria-pressed={savedPreview}
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors ${
                savedPreview
                  ? "bg-[var(--cz-bg-field)] text-[var(--cz-text-primary)]"
                  : "bg-[var(--cz-action-primary)] text-[var(--cz-on-primary)] hover:bg-[var(--cz-action-primary-hover)]"
              }`}
            >
              {savedPreview ? (
                <Check size={15} strokeWidth={2.2} />
              ) : (
                <Bookmark size={15} strokeWidth={2} />
              )}
              <span>{savedPreview ? ui.saved : ui.saveGuide}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Scroll Body — identical layout across Phone & Desktop */}
      <div
        className={`space-y-3.5 pb-10 ${
          isDesktop ? "mx-auto max-w-[760px] px-6 pt-5" : "px-4 pt-4"
        }`}
      >
        {/* Citizen Hero Card */}
        <section className="space-y-3.5 rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)] p-5">
          {/* Top Badge Row: GUIDE + Verification Confidence Pill */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-[6px] border border-[var(--cz-border-accent)] bg-[var(--cz-tint-9)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--cz-text-link)]">
              {ui.guideLabel}
            </span>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
                isConfirmed
                  ? "bg-[var(--cz-tint-9)] text-[var(--cz-text-link)]"
                  : "bg-[var(--cz-danger-bg)] text-[var(--cz-danger)]"
              }`}
            >
              {isConfirmed ? (
                <Shield size={13} strokeWidth={2} />
              ) : (
                <AlertTriangle size={13} strokeWidth={2} />
              )}
              <span>{confidenceLabel}</span>
            </span>
          </div>

          {/* Guide Title */}
          <h1 className="text-[22px] font-bold leading-[1.25] tracking-tight text-[var(--cz-text-primary)]">
            {titleRes.text || tCitizen("editor.untitled")}
            <FallbackBadge show={titleRes.isFallback} label={ui.enFallback} />
          </h1>

          {/* Agency Row with MapPin (Matches Mobile & Web Citizen App) */}
          {primaryAgencyName.text && (
            <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[var(--cz-text-link)]">
              <MapPin size={14} strokeWidth={2} className="shrink-0" />
              <span>{primaryAgencyName.text}</span>
            </div>
          )}

          {/* Summary */}
          <p className="text-[14.5px] leading-[1.55] text-[var(--cz-text-body)]">
            {summaryRes.text || tCitizen("citizen.summaryPlaceholder")}
            <FallbackBadge show={summaryRes.isFallback} label={ui.enFallback} />
          </p>

          {/* Optional Metadata Strip (Processing Time + Verified Date — matches guide/[id].tsx) */}
          {(processingText || verifiedDate) && (
            <div className="flex items-stretch gap-3 rounded-[14px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-inset)] px-3.5 py-3">
              {processingText && (
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1 text-[11.5px] font-medium text-[var(--cz-text-muted)]">
                    <Clock
                      size={12}
                      strokeWidth={2}
                      className="text-[var(--cz-text-link)]"
                    />
                    <span>{ui.estTime}</span>
                  </div>
                  <div className="text-[13.5px] font-semibold text-[var(--cz-text-primary)]">
                    {processingText}
                  </div>
                </div>
              )}

              {processingText && verifiedDate && (
                <div className="w-px bg-[var(--cz-border-subtle)]" />
              )}

              {verifiedDate && (
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center gap-1 text-[11.5px] font-medium text-[var(--cz-text-muted)]">
                    <Check
                      size={12}
                      strokeWidth={2.2}
                      className="text-[var(--cz-text-link)]"
                    />
                    <span>{ui.verified}</span>
                  </div>
                  <div className="text-[13.5px] font-semibold tabular-nums text-[var(--cz-text-primary)]">
                    {verifiedDate}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Primary Full-Width Pill Button: Open official site */}
          {primaryOfficialLink && (
            <a
              href={primaryOfficialLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full bg-[var(--cz-action-primary)] px-5 py-2.5 text-[14.5px] font-semibold text-[var(--cz-on-primary)] transition-colors hover:bg-[var(--cz-action-primary-hover)]"
            >
              <ExternalLink size={16} strokeWidth={2} />
              <span>{ui.openOfficial}</span>
            </a>
          )}
        </section>

        {/* Independent Citizen Guide Disclaimer */}
        <p className="px-1 text-[12px] leading-relaxed text-[var(--cz-text-muted)]">
          {ui.infoOnlyNotice}
        </p>

        {/* Unverified / Needs Review Info Notice Banner */}
        {!isConfirmed && (
          <div className="flex items-start gap-2.5 rounded-[14px] border border-[var(--cz-border-accent)] bg-[var(--cz-tint-6)] px-3.5 py-3">
            <Info
              size={18}
              strokeWidth={1.9}
              className="mt-0.5 shrink-0 text-[var(--cz-text-link)]"
            />
            <p className="text-[13px] leading-snug text-[var(--cz-text-primary)]">
              {ui.confirmOfficialNotice}
            </p>
          </div>
        )}

        {/* Standalone Callouts & Warnings */}
        {(guide.callouts ?? []).map((cal) => {
          const curCal = curLoc.callouts?.[cal.id];
          const enCal = enLoc.callouts?.[cal.id];
          const cTitle = pickField(curCal?.title, enCal?.title);
          const cBody = pickField(curCal?.body, enCal?.body);
          const isWarn = cal.kind === "warning";
          return (
            <section
              key={cal.id}
              className="space-y-2 rounded-[24px] border border-[var(--cz-border-accent)] bg-[var(--cz-tint-6)] p-4"
            >
              <div className="flex items-center gap-2">
                {isWarn ? (
                  <AlertTriangle
                    size={17}
                    strokeWidth={2}
                    className="shrink-0 text-[var(--cz-danger)]"
                  />
                ) : (
                  <Info
                    size={17}
                    strokeWidth={2}
                    className="shrink-0 text-[var(--cz-text-link)]"
                  />
                )}
                <h2 className="text-[15.5px] font-semibold text-[var(--cz-text-primary)]">
                  {cTitle.text || tCitizen("editor.infoCallout")}
                  <FallbackBadge
                    show={cTitle.isFallback}
                    label={ui.enFallback}
                  />
                </h2>
              </div>
              {cBody.text && (
                <div className="text-[14px] leading-relaxed text-[var(--cz-text-body)]">
                  <MarkdownView markdown={cBody.text} />
                </div>
              )}
            </section>
          );
        })}

        {/* Standalone Media Blocks */}
        {(guide.media ?? []).length > 0 && (
          <div className="space-y-3">
            {(guide.media ?? []).map((m) => {
              const altText =
                curLoc.media_alts?.[m.id] ||
                enLoc.media_alts?.[m.id] ||
                curLoc.media_alts?.[m.asset] ||
                enLoc.media_alts?.[m.asset] ||
                "";
              return (
                <figure
                  key={m.id}
                  className="overflow-hidden rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)]"
                >
                  <GuideMediaImage
                    asset={m.asset}
                    loading="lazy"
                    decoding="async"
                    alt={
                      m.decorative ? "" : altText || "Guide visual reference"
                    }
                    className="max-h-64 w-full bg-[var(--cz-bg-inset)] object-contain"
                  />
                  {!m.decorative && altText && (
                    <figcaption className="border-t border-[var(--cz-border-subtle)] px-4 py-3 text-[13px] text-[var(--cz-text-body)]">
                      {altText}
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </div>
        )}

        {/* Who Can Apply (Grouped Card) */}
        {eligibilityList.items.length > 0 && (
          <section className="space-y-3 rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)] p-5">
            <h2 className="text-[16px] font-semibold text-[var(--cz-text-primary)]">
              {ui.whoCanApply}
              <FallbackBadge
                show={eligibilityList.isFallback}
                label={ui.enFallback}
              />
            </h2>
            <ul className="space-y-2.5 text-[14.5px] leading-relaxed text-[var(--cz-text-primary)]">
              {eligibilityList.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--cz-tint-9)] text-[var(--cz-text-link)]">
                    <Check size={12} strokeWidth={2.4} />
                  </span>
                  <span className="flex-1">{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Required Documents (Section Header + Grouped Inset Card matching Images 1 & 2) */}
        {guide.documents.length > 0 && (
          <section className="space-y-2.5 pt-1">
            <h2 className="px-0.5 text-[16px] font-semibold text-[var(--cz-text-primary)]">
              {ui.requiredDocs}
            </h2>
            <div className="overflow-hidden rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)]">
              {guide.documents.map((docRef, idx) => {
                const doc = docById.get(docRef.document_id);
                const docName = pickLocalized(doc?.name, locale);
                const docDesc = pickLocalized(doc?.description, locale);
                const where = pickLocalized(doc?.where_to_get, locale);
                const isLast = idx === guide.documents.length - 1;

                return (
                  <div key={docRef.document_id} className="p-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--cz-tint-9)] text-[var(--cz-text-link)]">
                        <FileText size={16} strokeWidth={1.9} />
                      </span>
                      <div className="min-w-0 flex-1 text-[15px] font-semibold text-[var(--cz-text-primary)]">
                        {docName.text || docRef.document_id}
                        <FallbackBadge
                          show={docName.isFallback}
                          label={ui.enFallback}
                        />
                      </div>
                    </div>

                    <div className="mt-2 space-y-1 text-[13.5px] leading-relaxed text-[var(--cz-text-body)]">
                      <div className="lowercase text-[var(--cz-text-muted)]">
                        {docRef.requirement}
                      </div>
                      {where.text && (
                        <div className="text-[var(--cz-text-body)]">
                          {where.text}
                        </div>
                      )}
                      {docDesc.text && (
                        <div className="text-[var(--cz-text-muted)]">
                          {docDesc.text}
                        </div>
                      )}
                    </div>

                    {!isLast && (
                      <div className="mt-4 h-px bg-[var(--cz-border-subtle)]" />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Step-by-Step Instructions (Numbered Expandable Cards matching guide/[id].tsx) */}
        {sortedSteps.length > 0 && (
          <section className="space-y-2.5 pt-1">
            <h2 className="px-0.5 text-[16px] font-semibold text-[var(--cz-text-primary)]">
              {ui.stepsTitle}
            </h2>
            <div className="space-y-3">
              {sortedSteps.map((step, idx) => {
                const curStep = curLoc.steps[step.id];
                const enStep = enLoc.steps[step.id];
                const sTitle = pickField(curStep?.title, enStep?.title);
                const sBody = pickField(curStep?.body, enStep?.body);
                const sWarnings =
                  curStep?.warnings && curStep.warnings.length > 0
                    ? curStep.warnings
                    : (enStep?.warnings ?? []);
                const expanded = !collapsedSteps[step.id];

                return (
                  <article
                    key={step.id}
                    className="rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)] p-4"
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() =>
                        setCollapsedSteps((prev) => ({
                          ...prev,
                          [step.id]: expanded,
                        }))
                      }
                      className="flex min-h-[40px] w-full cursor-pointer items-center gap-3 text-left"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--cz-action-primary)] text-[12px] font-bold tabular-nums text-[var(--cz-on-primary)]">
                        {idx + 1}
                      </span>
                      <span className="min-w-0 flex-1 text-[15.5px] font-semibold leading-snug text-[var(--cz-text-primary)]">
                        {sTitle.text ||
                          `${tCitizen("citizen.stepLabel")} ${idx + 1}`}
                        <FallbackBadge
                          show={sTitle.isFallback}
                          label={ui.enFallback}
                        />
                      </span>
                      {expanded ? (
                        <ChevronDown
                          size={18}
                          strokeWidth={1.9}
                          className="shrink-0 text-[var(--cz-text-muted)]"
                        />
                      ) : (
                        <ChevronRight
                          size={18}
                          strokeWidth={1.9}
                          className="shrink-0 text-[var(--cz-text-muted)]"
                        />
                      )}
                    </button>

                    {expanded && (
                      <div className="mt-3 space-y-3 pl-10">
                        {sBody.text && (
                          <div className="text-[14px] leading-relaxed text-[var(--cz-text-body)]">
                            <MarkdownView markdown={sBody.text} />
                            {sBody.isFallback && (
                              <span className="mt-1 inline-block">
                                <FallbackBadge
                                  show={true}
                                  label={ui.enFallback}
                                />
                              </span>
                            )}
                          </div>
                        )}

                        {sWarnings.map((w, wIdx) => (
                          <div
                            key={wIdx}
                            className="flex items-start gap-2 rounded-[10px] border border-[var(--cz-danger-border)] bg-[var(--cz-danger-bg)] p-2.5 text-[12.5px] text-[var(--cz-danger)]"
                          >
                            <AlertTriangle
                              size={15}
                              strokeWidth={2}
                              className="mt-0.5 shrink-0"
                            />
                            <span>{w}</span>
                          </div>
                        ))}

                        {step.media.map((m, mIdx) => {
                          const alt =
                            m.alt?.[locale] ||
                            m.alt?.["en-LK"] ||
                            curLoc.media_alts?.[m.asset] ||
                            enLoc.media_alts?.[m.asset] ||
                            "";
                          return (
                            <GuideMediaImage
                              key={mIdx}
                              asset={m.asset}
                              loading="lazy"
                              decoding="async"
                              alt={
                                m.decorative
                                  ? ""
                                  : alt || `Step ${idx + 1} illustration`
                              }
                              className="max-h-48 w-full rounded-[12px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-inset)] object-contain"
                            />
                          );
                        })}

                        <div className="flex flex-wrap gap-2">
                          {step.link && isSafeHttpUrl(step.link.url) && (
                            <a
                              href={step.link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-action-primary)] px-4 py-1.5 text-[13px] font-semibold text-[var(--cz-on-primary)] hover:bg-[var(--cz-action-primary-hover)]"
                            >
                              <ExternalLink size={14} strokeWidth={2} />
                              <span>{ui.openOfficial}</span>
                            </a>
                          )}

                          {step.contact_ids.map((ctId) => {
                            const ct = contactById.get(ctId);
                            if (!ct) return null;
                            const isTel =
                              ct.type === "phone" ||
                              ct.type === "hotline" ||
                              ct.type === "whatsapp";
                            if (!isTel) return null;
                            return (
                              <a
                                key={ctId}
                                href={`tel:${ct.value.replace(/\s+/g, "")}`}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-bg-field)] px-4 py-1.5 text-[13px] font-semibold tabular-nums text-[var(--cz-text-link)]"
                              >
                                <Phone size={14} strokeWidth={2} />
                                <span>{ct.value}</span>
                              </a>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Common Mistakes */}
        {commonMistakesList.items.length > 0 && (
          <section className="space-y-2.5 rounded-[24px] border border-[var(--cz-danger-border)] bg-[var(--cz-bg-surface)] p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle
                size={16}
                strokeWidth={2}
                className="text-[var(--cz-danger)]"
              />
              <h2 className="text-[15.5px] font-semibold text-[var(--cz-text-primary)]">
                {tCitizen("fields.commonMistakes")}
                <FallbackBadge
                  show={commonMistakesList.isFallback}
                  label={ui.enFallback}
                />
              </h2>
            </div>
            <ul className="space-y-2 text-[13.5px] text-[var(--cz-text-body)]">
              {commonMistakesList.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <AlertTriangle
                    size={14}
                    strokeWidth={2}
                    className="mt-0.5 shrink-0 text-[var(--cz-danger)]"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Official Fees */}
        {guide.costs.length > 0 && (
          <section className="space-y-2.5 pt-1">
            <h2 className="px-0.5 text-[16px] font-semibold text-[var(--cz-text-primary)]">
              {ui.feesTitle}
            </h2>
            <div className="overflow-hidden rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)]">
              {guide.costs.map((c, idx) => {
                const note =
                  curLoc.cost_notes?.[c.id] || enLoc.cost_notes?.[c.id];
                const isLast = idx === guide.costs.length - 1;
                return (
                  <div key={c.id} className="p-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-[15px] font-semibold capitalize text-[var(--cz-text-primary)]">
                        {c.type}
                      </span>
                      <span className="shrink-0 text-[14px] font-bold tabular-nums text-[var(--cz-text-link)]">
                        {formatCurrency(c.amount, c.currency, locale)}
                      </span>
                    </div>
                    {note && (
                      <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--cz-text-body)]">
                        {note}
                      </p>
                    )}
                    {!isLast && (
                      <div className="mt-4 h-px bg-[var(--cz-border-subtle)]" />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Contact Information */}
        {guideContacts.length > 0 && (
          <section className="space-y-2.5 pt-1">
            <h2 className="px-0.5 text-[16px] font-semibold text-[var(--cz-text-primary)]">
              {ui.contactsTitle}
            </h2>
            <div className="space-y-3">
              {guideContacts.map((ct) => {
                const lbl = pickLocalized(ct.label, locale);
                const addr = pickLocalized(ct.address, locale);
                const mapsHref = resolveContactMapsHref(ct, addr.text);
                const isPhone =
                  ct.type === "phone" ||
                  ct.type === "hotline" ||
                  ct.type === "whatsapp";
                const isEmail = ct.type === "email";
                const isWeb =
                  ct.type === "website" && isSafeHttpUrl(ct.value);
                return (
                  <div
                    key={ct.id}
                    className="space-y-2 rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)] p-4"
                  >
                    <div className="text-[15px] font-semibold text-[var(--cz-text-primary)]">
                      {lbl.text}
                      <FallbackBadge
                        show={lbl.isFallback}
                        label={ui.enFallback}
                      />
                    </div>
                    {ct.hours && (
                      <div className="text-[13.5px] text-[var(--cz-text-body)]">
                        {ct.hours}
                      </div>
                    )}
                    {addr.text && (
                      <div className="flex items-start gap-1.5 text-[13.5px] text-[var(--cz-text-body)]">
                        <MapPin
                          size={14}
                          strokeWidth={1.9}
                          className="mt-0.5 shrink-0 text-[var(--cz-text-muted)]"
                        />
                        <span>{addr.text}</span>
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {isPhone && (
                        <a
                          href={`tel:${ct.value.replace(/\s+/g, "")}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-bg-field)] px-4 py-1.5 text-[13px] font-semibold tabular-nums text-[var(--cz-text-link)]"
                        >
                          <Phone size={14} strokeWidth={2} />
                          <span>{ct.value}</span>
                        </a>
                      )}
                      {isEmail && (
                        <a
                          href={`mailto:${ct.value}`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-bg-field)] px-4 py-1.5 text-[13px] font-semibold text-[var(--cz-text-link)]"
                        >
                          <Mail size={14} strokeWidth={2} />
                          <span>{ct.value}</span>
                        </a>
                      )}
                      {isWeb && (
                        <a
                          href={ct.value}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-bg-field)] px-4 py-1.5 text-[13px] font-semibold text-[var(--cz-text-link)]"
                        >
                          <ExternalLink size={14} strokeWidth={2} />
                          <span>{ui.openOfficial}</span>
                        </a>
                      )}
                      {mapsHref && (
                        <a
                          href={mapsHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--cz-bg-field)] px-4 py-1.5 text-[13px] font-semibold text-[var(--cz-text-link)]"
                        >
                          <MapPin size={14} strokeWidth={2} />
                          <span>{ui.openInMaps}</span>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* FAQs */}
        {faqs.items.length > 0 && (
          <section className="space-y-2.5 pt-1">
            <h2 className="px-0.5 text-[16px] font-semibold text-[var(--cz-text-primary)]">
              {ui.faqTitle}
              <FallbackBadge show={faqs.isFallback} label={ui.enFallback} />
            </h2>
            <div className="overflow-hidden rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)]">
              {faqs.items.map((faq, idx) => {
                const faqBlockId = faq.id || `faq_${idx}`;
                const open = Boolean(openFaqs[idx]);
                const isLast = idx === faqs.items.length - 1;
                return (
                  <div key={faqBlockId}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() =>
                        setOpenFaqs((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left text-[15px] font-semibold text-[var(--cz-text-primary)] hover:bg-[var(--cz-bg-hover)]"
                    >
                      <span className="flex-1">
                        {faq.q || tCitizen("editor.question")}
                      </span>
                      {open ? (
                        <ChevronDown
                          size={16}
                          strokeWidth={1.9}
                          className="shrink-0 text-[var(--cz-text-muted)]"
                        />
                      ) : (
                        <ChevronRight
                          size={16}
                          strokeWidth={1.9}
                          className="shrink-0 text-[var(--cz-text-muted)]"
                        />
                      )}
                    </button>
                    {open && (
                      <div className="px-4 pb-3.5 text-[14px] leading-relaxed text-[var(--cz-text-body)]">
                        {faq.a || tCitizen("editor.answer")}
                      </div>
                    )}
                    {!isLast && (
                      <div className="ml-4 h-px bg-[var(--cz-border-subtle)]" />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Official Sources */}
        {guide.sources.length > 0 && (
          <section className="space-y-2.5 pt-1">
            <h2 className="px-0.5 text-[16px] font-semibold text-[var(--cz-text-primary)]">
              {ui.sourcesTitle}
            </h2>
            <div className="overflow-hidden rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)]">
              {guide.sources.map((srcId, idx) => {
                const src = sourceById.get(srcId);
                if (!src) return null;
                const isLast = idx === guide.sources.length - 1;
                return (
                  <div key={srcId}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 px-4 py-3.5 hover:bg-[var(--cz-bg-hover)]"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cz-tint-9)] text-[var(--cz-text-link)]">
                        <ExternalLink size={15} strokeWidth={1.9} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold text-[var(--cz-text-primary)]">
                        {src.title}
                      </span>
                      <ChevronRight
                        size={16}
                        strokeWidth={1.9}
                        className="shrink-0 text-[var(--cz-text-muted)]"
                      />
                    </a>
                    {!isLast && (
                      <div className="ml-16 h-px bg-[var(--cz-border-subtle)]" />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Related Guides */}
        {guide.related.length > 0 && (
          <section className="space-y-2.5 pt-1">
            <h2 className="px-0.5 text-[16px] font-semibold text-[var(--cz-text-primary)]">
              {ui.relatedTitle}
            </h2>
            <div className="overflow-hidden rounded-[24px] border border-[var(--cz-border-subtle)] bg-[var(--cz-bg-surface)]">
              {guide.related.map((rel, idx) => {
                const matched = relatedGuides.find(
                  (g) => g.id === rel.guide_id,
                );
                const isLast = idx === guide.related.length - 1;
                return (
                  <div key={rel.guide_id}>
                    <div className="flex items-center gap-3 px-4 py-3.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--cz-tint-9)] text-[var(--cz-text-link)]">
                        <FileText size={15} strokeWidth={1.9} />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[14.5px] font-semibold text-[var(--cz-text-primary)]">
                        {matched?.title || rel.guide_id}
                      </span>
                      <ChevronRight
                        size={16}
                        strokeWidth={1.9}
                        className="shrink-0 text-[var(--cz-text-muted)]"
                      />
                    </div>
                    {!isLast && (
                      <div className="ml-16 h-px bg-[var(--cz-border-subtle)]" />
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Footer Actions (Report outdated info + Refresh — exact match to guide/[id].tsx) */}
        <div className="flex items-center justify-between pt-2 text-[13px] font-semibold text-[var(--cz-text-link)]">
          <span className="inline-flex items-center gap-1.5">
            <Flag size={14} strokeWidth={1.9} />
            <span>{ui.reportIssue}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <RotateCw size={14} strokeWidth={1.9} />
            <span>{ui.refresh}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
