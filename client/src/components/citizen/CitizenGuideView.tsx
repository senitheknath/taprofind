import { GuideMediaImage } from "@/components/common/GuideMediaImage";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Check,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  FileCheck2,
  Globe,
  HelpCircle,
  Info,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Smartphone,
  Wallet,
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
  type StepChannel,
} from "@shared/index";
import { MarkdownView } from "@/utils/MarkdownView";
import {
  formatStandardDate,
  localeCodeToUiLang,
  translate,
  type TranslationKey,
} from "@/i18n/translations";
import { BrandLogo } from "@/components/common/BrandLogo";

interface CitizenGuideViewProps {
  guide: Guide;
  locale: LocaleCode;
  contacts: Contact[];
  agencies: Agency[];
  documents: RequiredDocument[];
  sources: SourceRef[];
  relatedGuides?: GuideIndexItem[];
}

function ChannelIcon({ channel }: { channel: StepChannel }) {
  const cls = "h-3.5 w-3.5 shrink-0";
  switch (channel) {
    case "online":
      return <Globe size={14} className={cls} strokeWidth={1.85} />;
    case "in_person":
      return <MapPin size={14} className={cls} strokeWidth={1.85} />;
    case "app":
      return <Smartphone size={14} className={cls} strokeWidth={1.85} />;
    case "phone":
      return <Phone size={14} className={cls} strokeWidth={1.85} />;
    case "bank":
      return <Landmark size={14} className={cls} strokeWidth={1.85} />;
    case "post":
      return <Mail size={14} className={cls} strokeWidth={1.85} />;
    default:
      return <ExternalLink size={14} className={cls} strokeWidth={1.85} />;
  }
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
    <span className="ml-1.5 inline-flex items-center rounded-full bg-[var(--color-semantic-warning-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-semantic-warning)]">
      {label}
    </span>
  );
}

export function CitizenGuideView({
  guide,
  locale,
  contacts,
  agencies,
  documents,
  sources,
  relatedGuides = [],
}: CitizenGuideViewProps) {
  const [expandedSteps, setExpandedSteps] = useState<Record<string, boolean>>(
    {},
  );
  const [openFaqs, setOpenFaqs] = useState<Record<number, boolean>>({
    0: true,
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const uiLang = localeCodeToUiLang(locale);
  const tCitizen = (
    key: TranslationKey,
    vars?: Record<string, string | number>,
  ) => translate(uiLang, key, vars);

  const ui = {
    infoOnlyNotice: tCitizen("citizen.infoOnlyNotice"),
    estCost: tCitizen("citizen.estCost"),
    estTime: tCitizen("citizen.estTime"),
    whoCanApply: tCitizen("citizen.whoCanApply"),
    requiredDocs: tCitizen("citizen.requiredDocs"),
    whereToGo: tCitizen("citizen.whereToGo"),
    stepsTitle: tCitizen("citizen.stepsTitle"),
    openOfficial: tCitizen("citizen.officialLink"),
    feesTitle: tCitizen("citizen.feesTitle"),
    contactsTitle: tCitizen("citizen.contactsTitle"),
    faqTitle: tCitizen("citizen.faqTitle"),
    relatedTitle: tCitizen("citizen.relatedTitle"),
    sourcesTitle: tCitizen("citizen.sourcesTitle"),
    callNow: tCitizen("citizen.callNow"),
    copy: tCitizen("actions.copy"),
    copied: tCitizen("actions.copied"),
    free: tCitizen("citizen.free"),
    enFallback: tCitizen("citizen.enFallback"),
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

  const totalCostSummary = useMemo(() => {
    if (guide.costs.length > 0) {
      const nums = guide.costs
        .map((c) => Number(c.amount))
        .filter(Number.isFinite);
      const min = Math.min(...nums);
      const max = Math.max(...nums);
      if (max === 0) return ui.free;
      if (min === max) return formatCurrency(max, "LKR", locale);
      return `${formatCurrency(min, "LKR", locale)} – ${formatCurrency(max, "LKR", locale)}`;
    }
    const stepCosts = guide.steps
      .map((s) => (s.cost ? Number(s.cost.amount) : null))
      .filter((v): v is number => v !== null && Number.isFinite(v));
    if (stepCosts.length > 0) {
      const sum = stepCosts.reduce((a, b) => a + b, 0);
      return sum === 0 ? ui.free : formatCurrency(sum, "LKR", locale);
    }
    return ui.free;
  }, [guide.costs, guide.steps, locale, ui.free]);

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

  const copyValue = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(
        () => setCopiedId((prev) => (prev === id ? null : prev)),
        2000,
      );
    } catch {
      // ignore clipboard denial
    }
  };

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

  return (
    <div
      className={`min-h-full bg-[var(--color-bg-canvas)] pb-8 ${langClass}`}
      lang={locale}
    >
      {/* Compact Apple Navigation Bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <BrandLogo size={20} variant="main" surface="auto" />
          <span className="truncate text-[13px] font-semibold text-[var(--color-text-primary)]">
            {primaryAgencyName.text || tCitizen("app.name")}
          </span>
        </div>
        <span className="shrink-0 rounded-full bg-[var(--color-action-primary-soft)] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[var(--color-action-text)]">
          {guide.category.replace("-", " ")}
        </span>
      </header>

      <div className="space-y-4 px-4 pt-4">
        {/* Citizen Hero Card (Matches mobile GuideScreen hero card) */}
        <section className="rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-[6px] border border-[var(--color-border-primary)]/30 bg-[var(--color-action-primary-soft)] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-action-text)]">
              {tCitizen("citizen.guideLabel")}
            </span>
          </div>

          <h1 className="mt-3 text-[21px] font-bold leading-snug tracking-tight text-[var(--color-text-primary)]">
            {titleRes.text || tCitizen("editor.untitled")}
            <FallbackBadge show={titleRes.isFallback} label={ui.enFallback} />
          </h1>

          {guide.agency_ids.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-2">
              {guide.agency_ids.map((agId) => {
                const ag = agencyById.get(agId);
                if (!ag) return null;
                const nm = pickLocalized(ag.name, locale);
                return (
                  <span
                    key={agId}
                    className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--color-text-link)]"
                  >
                    <Building2 size={14} strokeWidth={1.85} />
                    {nm.text}
                  </span>
                );
              })}
            </div>
          )}

          <p className="mt-2.5 text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
            {summaryRes.text || tCitizen("citizen.summaryPlaceholder")}
            <FallbackBadge show={summaryRes.isFallback} label={ui.enFallback} />
          </p>

          {/* Hairline Metadata Strip (Fees / Processing / Verified) */}
          <div className="mt-4 grid grid-cols-2 divide-x divide-[var(--color-border-subtle)] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] py-2.5 ">
            <div className="px-3">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--color-text-muted)]">
                <Wallet
                  size={12}
                  className="text-[var(--color-action-text)]"
                  strokeWidth={1.85}
                />
                <span>{ui.estCost}</span>
              </div>
              <div className="mt-0.5 text-[13px] font-semibold tabular-nums text-[var(--color-text-primary)]">
                {totalCostSummary}
              </div>
            </div>

            <div className="px-3">
              <div className="flex items-center gap-1 text-[11px] font-medium text-[var(--color-text-muted)]">
                <Clock
                  size={12}
                  className="text-[var(--color-action-text)]"
                  strokeWidth={1.85}
                />
                <span>{ui.estTime}</span>
              </div>
              <div className="mt-0.5 text-[13px] font-semibold text-[var(--color-text-primary)]">
                {guide.processing_time
                  ? formatDurationRange(guide.processing_time, locale)
                  : tCitizen("citizen.varies")}
              </div>
            </div>
          </div>

          {/* Primary Official Portal Action */}
          {primaryOfficialLink && (
            <div className="mt-4">
              <a
                href={primaryOfficialLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[var(--color-action-primary)] px-4 py-2.5 text-[13px] font-semibold text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-action-primary-hover)]"
              >
                <ExternalLink size={15} strokeWidth={1.9} />
                {ui.openOfficial}
              </a>
            </div>
          )}
        </section>

        <p className="px-1 text-[11px] text-[var(--color-text-muted)]">
          {ui.infoOnlyNotice}
        </p>

        {/* Standalone Warning / Tip Callouts */}
        {(guide.callouts ?? []).map((cal) => {
          const curCal = curLoc.callouts?.[cal.id];
          const enCal = enLoc.callouts?.[cal.id];
          const cTitle = pickField(curCal?.title, enCal?.title);
          const cBody = pickField(curCal?.body, enCal?.body);
          const isWarn = cal.kind === "warning";
          return (
            <div
              key={cal.id}
              className={`rounded-[16px] border p-4 ${
                isWarn
                  ? "border-[var(--color-semantic-warning)] bg-[var(--color-semantic-warning-soft)]"
                  : "border-[var(--color-border-primary)]/30 bg-[var(--color-action-primary-soft)]"
              }`}
            >
              <div className="flex items-start gap-2.5">
                {isWarn ? (
                  <AlertTriangle
                    size={16}
                    className="mt-0.5 shrink-0 text-[var(--color-semantic-warning)]"
                    strokeWidth={1.85}
                  />
                ) : (
                  <Info
                    size={16}
                    className="mt-0.5 shrink-0 text-[var(--color-action-text)]"
                    strokeWidth={1.85}
                  />
                )}
                <div className="min-w-0 flex-1 text-[13px]">
                  {cTitle.text && (
                    <div className="font-semibold text-[var(--color-text-primary)]">
                      {cTitle.text}
                      <FallbackBadge
                        show={cTitle.isFallback}
                        label={ui.enFallback}
                      />
                    </div>
                  )}
                  <div className="mt-0.5 text-[var(--color-text-primary)]">
                    <MarkdownView markdown={cBody.text} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Standalone Media Gallery */}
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
                  className="overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]"
                >
                  <GuideMediaImage
                    asset={m.asset}
                    loading="lazy"
                    decoding="async"
                    alt={
                      m.decorative ? "" : altText || "Guide visual reference"
                    }
                    className="max-h-64 w-full bg-[var(--color-bg-canvas)] object-contain"
                  />
                  {!m.decorative && altText && (
                    <figcaption className="border-t border-[var(--color-border-subtle)] px-4 py-2.5 text-xs text-[var(--color-text-secondary)]">
                      {altText}
                    </figcaption>
                  )}
                </figure>
              );
            })}
          </div>
        )}

        {/* Who Can Apply (Apple Grouped Card) */}
        {eligibilityList.items.length > 0 && (
          <section className="rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4">
            <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
              {ui.whoCanApply}
              <FallbackBadge
                show={eligibilityList.isFallback}
                label={ui.enFallback}
              />
            </h2>
            <ul className="mt-2.5 space-y-2 text-[14px] text-[var(--color-text-primary)]">
              {eligibilityList.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-action-primary-soft)] text-[var(--color-action-text)]">
                    <Check size={12} strokeWidth={2.2} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Required Documents (Apple Grouped Inset List) */}
        {guide.documents.length > 0 && (
          <section className="space-y-2">
            <h2 className="px-0.5 text-[15px] font-semibold text-[var(--color-text-primary)]">
              {ui.requiredDocs}
            </h2>
            <ul className="divide-y divide-[var(--color-border-subtle)] overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
              {guide.documents.map((docRef) => {
                const doc = docById.get(docRef.document_id);
                const docName = pickLocalized(doc?.name, locale);
                const docDesc = pickLocalized(doc?.description, locale);
                const where = pickLocalized(doc?.where_to_get, locale);

                return (
                  <li key={docRef.document_id} className="p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--color-action-primary-soft)] text-[var(--color-action-text)]">
                        <FileCheck2 size={15} strokeWidth={1.85} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                            {docName.text || docRef.document_id}
                          </span>
                          <FallbackBadge
                            show={docName.isFallback}
                            label={ui.enFallback}
                          />
                          <span className="rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--color-text-secondary)]">
                            {docRef.requirement}
                          </span>
                        </div>
                        {docDesc.text && (
                          <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--color-text-secondary)]">
                            {docDesc.text}
                          </p>
                        )}
                        {where.text && (
                          <p className="mt-1 text-[11.5px] font-medium text-[var(--color-text-link)]">
                            {ui.whereToGo}: {where.text}
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Step-by-step List (Apple + Uber Numbered Expandable Cards) */}
        <section className="space-y-2.5">
          <h2 className="px-0.5 text-[15px] font-semibold text-[var(--color-text-primary)]">
            {ui.stepsTitle}
          </h2>
          {sortedSteps.map((step) => {
            const curStep = curLoc.steps[step.id];
            const enStep = enLoc.steps[step.id];
            const sTitle = pickField(curStep?.title, enStep?.title);
            const sBody = pickField(curStep?.body, enStep?.body);
            const sWarnings =
              curStep?.warnings && curStep.warnings.length > 0
                ? curStep.warnings
                : (enStep?.warnings ?? []);
            const isExpanded = expandedSteps[step.id] ?? true;

            return (
              <article
                key={step.id}
                className="rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-action-primary)] text-xs font-bold tabular-nums text-[var(--color-on-primary)]">
                      {step.order}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-action-text)]">
                        <ChannelIcon channel={step.channel} />
                        <span>{tCitizen(`stepMethod.${step.channel}`)}</span>
                        <span>·</span>
                        <span>{step.action}</span>
                      </div>
                      <h3 className="mt-0.5 text-[15px] font-semibold text-[var(--color-text-primary)]">
                        {sTitle.text ||
                          `${tCitizen("citizen.stepLabel")} ${step.order}`}
                        <FallbackBadge
                          show={sTitle.isFallback}
                          label={ui.enFallback}
                        />
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={
                      isExpanded
                        ? "Collapse step details"
                        : "Expand step details"
                    }
                    aria-expanded={isExpanded}
                    onClick={() => {
                      setExpandedSteps((prev) => ({
                        ...prev,
                        [step.id]: !isExpanded,
                      }));
                    }}
                    className="cursor-pointer rounded-full p-2 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-canvas)]"
                  >
                    <ChevronDown
                      size={16}
                      className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                      strokeWidth={1.85}
                    />
                  </button>
                </div>

                {isExpanded && (
                  <div className="mt-3 space-y-3 pl-10">
                    {(step.cost || step.duration) && (
                      <div className="flex flex-wrap gap-2 text-xs">
                        {step.cost && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-2.5 py-1 font-medium text-[var(--color-text-primary)]">
                            <Wallet
                              size={13}
                              strokeWidth={1.85}
                              className="text-[var(--color-action-text)]"
                            />
                            {formatCurrency(
                              step.cost.amount,
                              step.cost.currency,
                              locale,
                            )}
                          </span>
                        )}
                        {step.duration && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-2.5 py-1 font-medium text-[var(--color-text-primary)]">
                            <Clock
                              size={13}
                              strokeWidth={1.85}
                              className="text-[var(--color-action-text)]"
                            />
                            {formatDurationRange(step.duration, locale)}
                          </span>
                        )}
                      </div>
                    )}

                    {sBody.text && (
                      <div>
                        <MarkdownView markdown={sBody.text} />
                        {sBody.isFallback && (
                          <span className="mt-1 inline-block">
                            <FallbackBadge show={true} label={ui.enFallback} />
                          </span>
                        )}
                      </div>
                    )}

                    {sWarnings.map((w, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2 rounded-[10px] bg-[var(--color-semantic-warning-soft)] p-2.5 text-xs text-[var(--color-semantic-warning)]"
                      >
                        <AlertTriangle
                          size={15}
                          className="mt-0.5 shrink-0"
                          strokeWidth={1.85}
                        />
                        <span>{w}</span>
                      </div>
                    ))}

                    {step.media.map((m, idx) => {
                      const alt =
                        m.alt?.[locale] ||
                        m.alt?.["en-LK"] ||
                        curLoc.media_alts?.[m.asset] ||
                        enLoc.media_alts?.[m.asset] ||
                        "";
                      return (
                        <GuideMediaImage
                          key={idx}
                          asset={m.asset}
                          loading="lazy"
                          decoding="async"
                          alt={
                            m.decorative
                              ? ""
                              : alt || `Step ${step.order} illustration`
                          }
                          className="max-h-48 w-full rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] object-contain"
                        />
                      );
                    })}

                    {step.link && isSafeHttpUrl(step.link.url) && (
                      <div>
                        <a
                          href={step.link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-[var(--color-action-primary)] px-4 py-1.5 text-xs font-semibold text-[var(--color-on-primary)] hover:bg-[var(--color-action-primary-hover)]"
                        >
                          <ExternalLink size={14} strokeWidth={1.85} />
                          {ui.openOfficial}
                        </a>
                      </div>
                    )}

                    {step.contact_ids.length > 0 && (
                      <div className="space-y-2">
                        {step.contact_ids.map((ctId) => {
                          const ct = contactById.get(ctId);
                          if (!ct) return null;
                          const lbl = pickLocalized(ct.label, locale);
                          const addr = pickLocalized(ct.address, locale);
                          const isTel =
                            ct.type === "phone" ||
                            ct.type === "hotline" ||
                            ct.type === "whatsapp";
                          return (
                            <div
                              key={ctId}
                              className="rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-3 text-xs"
                            >
                              <div className="font-semibold text-[var(--color-text-primary)]">
                                {lbl.text}
                              </div>
                              {addr.text && (
                                <div className="mt-0.5 flex items-center gap-1 text-[var(--color-text-secondary)]">
                                  <MapPin
                                    size={14}
                                    strokeWidth={1.8}
                                    className="shrink-0"
                                  />
                                  <span>{addr.text}</span>
                                </div>
                              )}
                              <div className="mt-2 flex flex-wrap gap-2">
                                {isTel ? (
                                  <a
                                    href={`tel:${ct.value.replace(/\s+/g, "")}`}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-action-primary-soft)] px-3 py-1 font-semibold text-[var(--color-action-text)]"
                                  >
                                    <Phone size={13} strokeWidth={1.85} />{" "}
                                    {ui.callNow}: {ct.value}
                                  </a>
                                ) : (
                                  <span className="font-mono text-[var(--color-text-secondary)]">
                                    {ct.value}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>

        {/* Common Mistakes */}
        {commonMistakesList.items.length > 0 && (
          <section className="rounded-[16px] border border-[var(--color-semantic-warning)]/40 bg-[var(--color-bg-surface)] p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle
                size={16}
                className="text-[var(--color-semantic-warning)]"
                strokeWidth={1.85}
              />
              <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                {tCitizen("fields.commonMistakes")}
                <FallbackBadge
                  show={commonMistakesList.isFallback}
                  label={ui.enFallback}
                />
              </h2>
            </div>
            <ul className="mt-2.5 space-y-2 text-[13px] text-[var(--color-text-secondary)]">
              {commonMistakesList.items.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <AlertTriangle
                    size={15}
                    className="mt-0.5 shrink-0 text-[var(--color-semantic-warning)]"
                    strokeWidth={1.8}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Official Fees */}
        {guide.costs.length > 0 && (
          <section className="space-y-2">
            <h2 className="px-0.5 text-[15px] font-semibold text-[var(--color-text-primary)]">
              {ui.feesTitle}
            </h2>
            <div className="divide-y divide-[var(--color-border-subtle)] overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
              {guide.costs.map((c) => {
                const note =
                  curLoc.cost_notes?.[c.id] || enLoc.cost_notes?.[c.id];
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"
                  >
                    <div>
                      <span className="font-semibold capitalize text-[var(--color-text-primary)]">
                        {c.type}
                      </span>
                      {note && (
                        <p className="text-xs text-[var(--color-text-secondary)]">
                          {note}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-bold tabular-nums text-[var(--color-action-text)]">
                      {formatCurrency(c.amount, c.currency, locale)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Guide-level Contact Cards */}
        {guideContacts.length > 0 && (
          <section className="space-y-2.5">
            <h2 className="px-0.5 text-[15px] font-semibold text-[var(--color-text-primary)]">
              {ui.contactsTitle}
            </h2>
            {guideContacts.map((ct) => {
              const lbl = pickLocalized(ct.label, locale);
              const addr = pickLocalized(ct.address, locale);
              const isPhone =
                ct.type === "phone" ||
                ct.type === "hotline" ||
                ct.type === "whatsapp";
              const isEmail = ct.type === "email";
              return (
                <div
                  key={ct.id}
                  className="rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                        {ct.type}
                      </div>
                      <div className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                        {lbl.text}
                        <FallbackBadge
                          show={lbl.isFallback}
                          label={ui.enFallback}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        copyValue(ct.id, ct.value);
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[var(--color-border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-canvas)]"
                    >
                      <Copy size={13} strokeWidth={1.85} />
                      {copiedId === ct.id ? ui.copied : ui.copy}
                    </button>
                  </div>

                  {ct.hours && (
                    <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                      {ct.hours}
                    </p>
                  )}
                  {addr.text && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-[var(--color-text-secondary)]">
                      <MapPin
                        size={14}
                        strokeWidth={1.85}
                        className="shrink-0 text-[var(--color-action-text)]"
                      />
                      <span>{addr.text}</span>
                    </p>
                  )}

                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {isPhone && (
                      <a
                        href={`tel:${ct.value.replace(/\s+/g, "")}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-action-primary)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-on-primary)]"
                      >
                        <Phone size={13} strokeWidth={1.85} />
                        {ct.value}
                      </a>
                    )}
                    {isEmail && (
                      <a
                        href={`mailto:${ct.value}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-action-primary-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--color-action-text)]"
                      >
                        <Mail size={13} strokeWidth={1.85} />
                        {ct.value}
                      </a>
                    )}
                    {!isPhone && !isEmail && (
                      <span className="font-mono text-xs text-[var(--color-text-primary)]">
                        {ct.value}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* FAQ Accordion (Apple Grouped List) */}
        {faqs.items.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center gap-2 px-0.5">
              <HelpCircle
                size={15}
                className="text-[var(--color-action-text)]"
                strokeWidth={1.85}
              />
              <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
                {ui.faqTitle}
                <FallbackBadge show={faqs.isFallback} label={ui.enFallback} />
              </h2>
            </div>

            <div className="divide-y divide-[var(--color-border-subtle)] overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
              {faqs.items.map((faq, idx) => {
                const faqBlockId = faq.id || `faq_${idx}`;
                const open = Boolean(openFaqs[idx]);
                return (
                  <div key={faqBlockId} className="px-4 py-3">
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => {
                        setOpenFaqs((prev) => ({ ...prev, [idx]: !prev[idx] }));
                      }}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 text-left text-[14px] font-semibold text-[var(--color-text-primary)]"
                    >
                      <span>{faq.q || tCitizen("editor.question")}</span>
                      <ChevronDown
                        size={16}
                        strokeWidth={1.85}
                        className={`h-4 w-4 shrink-0 text-[var(--color-text-muted)] transition-transform ${open ? "rotate-180" : ""}`}
                      />
                    </button>
                    {open && (
                      <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                        {faq.a || tCitizen("editor.answer")}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Official Sources (Apple Grouped Rows) */}
        {guide.sources.length > 0 && (
          <section className="space-y-2">
            <h2 className="px-0.5 text-[15px] font-semibold text-[var(--color-text-primary)]">
              {ui.sourcesTitle}
            </h2>
            <div className="divide-y divide-[var(--color-border-subtle)] overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
              {guide.sources.map((srcId) => {
                const src = sourceById.get(srcId);
                if (!src) return null;
                return (
                  <a
                    key={srcId}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 px-4 py-3 text-[13px] hover:bg-[var(--color-bg-canvas)]"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--color-action-primary-soft)] text-[var(--color-action-text)]">
                        <ExternalLink size={14} strokeWidth={1.85} />
                      </span>
                      <span className="truncate font-semibold text-[var(--color-text-primary)]">
                        {src.title}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] tabular-nums text-[var(--color-text-muted)]">
                      {formatStandardDate(src.retrieved_at)}
                    </span>
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* Related Guides (Apple Grouped Rows) */}
        {guide.related.length > 0 && (
          <section className="space-y-2">
            <h2 className="px-0.5 text-[15px] font-semibold text-[var(--color-text-primary)]">
              {ui.relatedTitle}
            </h2>
            <div className="divide-y divide-[var(--color-border-subtle)] overflow-hidden rounded-[16px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]">
              {guide.related.map((rel) => {
                const matched = relatedGuides.find(
                  (g) => g.id === rel.guide_id,
                );
                return (
                  <div
                    key={rel.guide_id}
                    className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"
                  >
                    <span className="font-semibold text-[var(--color-text-primary)]">
                      {matched?.title || rel.guide_id}
                    </span>
                    <span className="rounded-full bg-[var(--color-action-primary-soft)] px-2.5 py-0.5 text-[10px] font-semibold capitalize text-[var(--color-action-text)]">
                      {rel.relation.replace("_", " ")}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
