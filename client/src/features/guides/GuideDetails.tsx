import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ChevronDown, Lock, Trash2 } from "lucide-react";
import {
  GuideCategorySchema,
  GuideTypeSchema,
  PUBLISH_LIMITS,
  RelatedRelationSchema,
  formatDurationRange,
  parseDurationRange,
  slugify,
  type GuideCategory,
  type GuideType,
  type GuideVariant,
  type RelatedRelation,
} from "@shared/index";
import {
  Card,
  INPUT_CLASS,
  LABEL_CLASS,
} from "@/components/common/UiPrimitives";
import { SearchOrCreatePicker } from "@/components/editor/SearchOrCreatePicker";

import type { GuideEditorModel } from "./types";

export function GuideDetails({
  notify,
  t,
  guide,
  hasPublished,
  locale,
  moreOpen,
  setMoreOpen,
  slugTouched,
  setSlugTouched,
  procTimeDraft,
  setProcTimeDraft,
  eligibilityDraft,
  setEligibilityDraft,
  searchTermsDraft,
  setSearchTermsDraft,
  mistakesDraft,
  setMistakesDraft,
  contacts,
  agencies,
  documents,
  sources,
  allGuides,
  loadCollections,
  updateGuide,
  langAttr,
  readiness,
  showValidationErrors,
}: Pick<
  GuideEditorModel,
  | "notify"
  | "t"
  | "guide"
  | "hasPublished"
  | "locale"
  | "moreOpen"
  | "setMoreOpen"
  | "slugTouched"
  | "setSlugTouched"
  | "procTimeDraft"
  | "setProcTimeDraft"
  | "eligibilityDraft"
  | "setEligibilityDraft"
  | "searchTermsDraft"
  | "setSearchTermsDraft"
  | "mistakesDraft"
  | "setMistakesDraft"
  | "contacts"
  | "agencies"
  | "documents"
  | "sources"
  | "allGuides"
  | "loadCollections"
  | "updateGuide"
  | "langAttr"
  | "readiness"
  | "showValidationErrors"
>) {
  const curLoc = guide.locales[locale];
  const enLoc = guide.locales["en-LK"];
  const fieldError = (field: string) =>
    showValidationErrors
      ? readiness?.errors.find((e) => e.field === field)?.message
      : undefined;

  return (
    <Card className="p-4 space-y-4">
      <h2 className="text-sm font-bold text-[var(--color-text-primary)]">
        {t("editor.basicsTitle")}
      </h2>

      <div>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="guide-title" className={LABEL_CLASS}>
            {t("fields.title")} *
            {locale !== "en-LK" && enLoc.title && !curLoc.title && (
              <span className="ml-2 font-normal text-[var(--color-text-muted)]">
                {t("editor.enFallbackLabel")}: {enLoc.title}
              </span>
            )}
          </label>
          <span
            className={`text-[11px] tabular-nums ${
              curLoc.title.trim().length > PUBLISH_LIMITS.titleMax
                ? "font-semibold text-[var(--color-semantic-danger)]"
                : "text-[var(--color-text-muted)]"
            }`}
          >
            {curLoc.title.trim().length}/{PUBLISH_LIMITS.titleMax}
          </span>
        </div>
        <Input
          id="guide-title"
          type="text"
          maxLength={PUBLISH_LIMITS.titleMax + 20}
          lang={langAttr}
          value={curLoc.title}
          onChange={(e) => {
            const val = e.target.value;
            updateGuide((prev) => {
              const nextSlug =
                locale === "en-LK" &&
                !hasPublished &&
                !slugTouched &&
                val.trim()
                  ? slugify(val)
                  : prev.slug;
              return {
                ...prev,
                slug: nextSlug,
                locales: {
                  ...prev.locales,
                  [locale]: {
                    ...prev.locales[locale],
                    status:
                      prev.locales[locale].status === "missing"
                        ? "draft"
                        : prev.locales[locale].status,
                    title: val,
                  },
                },
              };
            });
          }}
          className={`${INPUT_CLASS} ${
            locale === "si-LK" ? "lang-si" : locale === "ta-LK" ? "lang-ta" : ""
          }`}
        />
        {fieldError(`locales.${locale}.title`) && (
          <p className="mt-1 text-xs font-medium text-[var(--sem-danger-text)]">
            {fieldError(`locales.${locale}.title`)}
          </p>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="guide-summary" className={LABEL_CLASS}>
            {t("fields.summary")} *
          </label>
          <span
            className={`text-[11px] tabular-nums ${
              curLoc.summary.trim().length > PUBLISH_LIMITS.summaryMax
                ? "font-semibold text-[var(--color-semantic-danger)]"
                : "text-[var(--color-text-muted)]"
            }`}
          >
            {curLoc.summary.trim().length}/{PUBLISH_LIMITS.summaryMax}
          </span>
        </div>
        <textarea
          id="guide-summary"
          rows={3}
          lang={langAttr}
          value={curLoc.summary}
          onChange={(e) => {
            const val = e.target.value;
            updateGuide((prev) => ({
              ...prev,
              locales: {
                ...prev.locales,
                [locale]: {
                  ...prev.locales[locale],
                  status:
                    prev.locales[locale].status === "missing"
                      ? "draft"
                      : prev.locales[locale].status,
                  summary: val,
                },
              },
            }));
          }}
          className={`${INPUT_CLASS} ${
            locale === "si-LK" ? "lang-si" : locale === "ta-LK" ? "lang-ta" : ""
          }`}
        />
        {fieldError(`locales.${locale}.summary`) && (
          <p className="mt-1 text-xs font-medium text-[var(--sem-danger-text)]">
            {fieldError(`locales.${locale}.summary`)}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="guide-category" className={LABEL_CLASS}>
            {t("fields.category")}
          </label>
          <NativeSelect
            id="guide-category"
            value={guide.category}
            onChange={(e) =>
              updateGuide((prev) => ({
                ...prev,
                category: e.target.value as GuideCategory,
              }))
            }
            className={INPUT_CLASS}
          >
            {GuideCategorySchema.options.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div>
          <label htmlFor="guide-type" className={LABEL_CLASS}>
            {t("fields.type")}
          </label>
          <NativeSelect
            id="guide-type"
            value={guide.type}
            onChange={(e) =>
              updateGuide((prev) => ({
                ...prev,
                type: e.target.value as GuideType,
              }))
            }
            className={INPUT_CLASS}
          >
            {GuideTypeSchema.options.map((tp) => (
              <option key={tp} value={tp}>
                {tp}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div>
          <label htmlFor="guide-service" className={LABEL_CLASS}>
            {t("fields.serviceName")} *
          </label>
          <Input
            id="guide-service"
            type="text"
            value={guide.service_name}
            onChange={(e) =>
              updateGuide((prev) => ({ ...prev, service_name: e.target.value }))
            }
            className={INPUT_CLASS}
          />
          {fieldError("service_name") && (
            <p className="mt-1 text-xs font-medium text-[var(--sem-danger-text)]">
              {fieldError("service_name")}
            </p>
          )}
        </div>
      </div>

      {/* Agencies & Official Sources */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div id="guide-agencies">
          <SearchOrCreatePicker
            kind="agencies"
            label={`${t("fields.agencies")} *`}
            selectedIds={guide.agency_ids}
            onAdd={(id) =>
              updateGuide((prev) => ({
                ...prev,
                agency_ids: prev.agency_ids.includes(id)
                  ? prev.agency_ids
                  : [...prev.agency_ids, id],
              }))
            }
            onRemove={(id) =>
              updateGuide((prev) => ({
                ...prev,
                agency_ids: prev.agency_ids.filter((x) => x !== id),
              }))
            }
            contacts={contacts}
            agencies={agencies}
            documents={documents}
            sources={sources}
            guides={allGuides}
            onCreatedOrUpdated={loadCollections}
          />
          {fieldError("agency_ids") && (
            <p className="mt-1 text-xs font-medium text-[var(--sem-danger-text)]">
              {fieldError("agency_ids")}
            </p>
          )}
        </div>

        <div id="guide-sources">
          <SearchOrCreatePicker
            kind="sources"
            label={t("fields.officialSources")}
            selectedIds={guide.sources}
            onAdd={(id) =>
              updateGuide((prev) => ({
                ...prev,
                sources: prev.sources.includes(id)
                  ? prev.sources
                  : [...prev.sources, id],
              }))
            }
            onRemove={(id) =>
              updateGuide((prev) => ({
                ...prev,
                sources: prev.sources.filter((x) => x !== id),
              }))
            }
            contacts={contacts}
            agencies={agencies}
            documents={documents}
            sources={sources}
            guides={allGuides}
            onCreatedOrUpdated={loadCollections}
          />
          {fieldError("sources") && (
            <p className="mt-1 text-xs font-medium text-[var(--sem-danger-text)]">
              {fieldError("sources")}
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-[var(--color-border-subtle)] pt-3">
        <button
          type="button"
          onClick={() => setMoreOpen((prev) => !prev)}
          aria-expanded={moreOpen}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-action-text)] hover:underline cursor-pointer"
        >
          <span>{t("editor.moreOptions")}</span>
          <ChevronDown
            size={16}
            strokeWidth={1.75}
            className={`h-3.5 w-3.5 transition-transform ${moreOpen ? "rotate-180" : ""}`}
          />
        </button>
      </div>

      {moreOpen && (
        <div className="space-y-4 border-t border-[var(--color-border-subtle)] pt-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="guide-variant" className={LABEL_CLASS}>
                {t("fields.variant")}
              </label>
              <NativeSelect
                id="guide-variant"
                value={guide.variant ?? ""}
                onChange={(e) =>
                  updateGuide((prev) => ({
                    ...prev,
                    variant: (e.target.value || null) as GuideVariant,
                  }))
                }
                className={INPUT_CLASS}
              >
                <option value="">{t("fields.none")}</option>
                <option value="first-time">first-time</option>
                <option value="lost">lost</option>
                <option value="damaged">damaged</option>
                <option value="correction">correction</option>
              </NativeSelect>
            </div>

            <div>
              <label htmlFor="guide-slug" className={LABEL_CLASS}>
                {t("fields.slug")}{" "}
                {hasPublished && (
                  <Lock size={16} strokeWidth={1.75} className="inline ml-1" />
                )}
              </label>
              <Input
                id="guide-slug"
                type="text"
                disabled={hasPublished}
                value={guide.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  updateGuide((prev) => ({
                    ...prev,
                    slug: slugify(e.target.value),
                  }));
                }}
                className={`${INPUT_CLASS} font-mono text-xs disabled:opacity-60`}
              />
              <p className="mt-0.5 text-[10px] text-[var(--color-text-muted)]">
                {hasPublished
                  ? t("editor.slugLockedHint")
                  : t("editor.slugAutoHint")}
              </p>
            </div>

            <div>
              <label htmlFor="guide-proc-time" className={LABEL_CLASS}>
                {t("citizen.estTime")}
              </label>
              <Input
                id="guide-proc-time"
                type="text"
                value={procTimeDraft}
                onChange={(e) => setProcTimeDraft(e.target.value)}
                onBlur={() => {
                  if (!procTimeDraft.trim()) {
                    updateGuide((prev) => ({ ...prev, processing_time: null }));
                    return;
                  }
                  const parsed = parseDurationRange(procTimeDraft);
                  if (!parsed) {
                    notify({
                      tone: "warning",
                      title: t("msg.invalidDuration"),
                    });
                    return;
                  }
                  setProcTimeDraft(formatDurationRange(parsed, "en-LK"));
                  updateGuide((prev) => ({ ...prev, processing_time: parsed }));
                }}
                placeholder="3–14 days"
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Eligibility and search terms */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="guide-eligibility" className={LABEL_CLASS}>
                {t("fields.eligibility")}
              </label>
              <textarea
                id="guide-eligibility"
                rows={3}
                lang={langAttr}
                value={eligibilityDraft}
                placeholder={t("editor.perLineHint")}
                onChange={(e) => {
                  const val = e.target.value;
                  setEligibilityDraft(val);
                  const lines = val
                    .split("\n")
                    .map((l) => l.trim())
                    .filter(Boolean);
                  updateGuide((prev) => ({
                    ...prev,
                    locales: {
                      ...prev.locales,
                      [locale]: { ...prev.locales[locale], eligibility: lines },
                    },
                  }));
                }}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label htmlFor="guide-search-terms" className={LABEL_CLASS}>
                {t("fields.searchTerms")}
              </label>
              <Input
                id="guide-search-terms"
                type="text"
                lang={langAttr}
                value={searchTermsDraft}
                placeholder={t("editor.commaHint")}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchTermsDraft(val);
                  const terms = val
                    .split(",")
                    .map((term) => term.trim())
                    .filter(Boolean);
                  updateGuide((prev) => ({
                    ...prev,
                    locales: {
                      ...prev.locales,
                      [locale]: {
                        ...prev.locales[locale],
                        search_terms: terms,
                      },
                    },
                  }));
                }}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          {/* Common mistakes */}
          <div>
            <label htmlFor="guide-mistakes" className={LABEL_CLASS}>
              {t("fields.commonMistakes")}
            </label>
            <textarea
              id="guide-mistakes"
              rows={4}
              lang={langAttr}
              value={mistakesDraft}
              placeholder={t("editor.perLineHint")}
              onChange={(e) => {
                const val = e.target.value;
                setMistakesDraft(val);
                const list = val
                  .split("\n")
                  .map((l) => l.trim())
                  .filter(Boolean);
                updateGuide((prev) => ({
                  ...prev,
                  locales: {
                    ...prev.locales,
                    [locale]: {
                      ...prev.locales[locale],
                      common_mistakes: list,
                    },
                  },
                }));
              }}
              className={INPUT_CLASS}
            />
          </div>

          {/* Related guides */}
          <div
            id="guide-related"
            className="space-y-2 border-t border-[var(--color-border-subtle)] pt-3"
          >
            <SearchOrCreatePicker
              kind="guides"
              label={t("citizen.relatedTitle")}
              selectedIds={guide.related.map((r) => r.guide_id)}
              onAdd={(relId) => {
                if (relId === guide.id) return;
                updateGuide((prev) => ({
                  ...prev,
                  related: prev.related.some((r) => r.guide_id === relId)
                    ? prev.related
                    : [
                        ...prev.related,
                        { guide_id: relId, relation: "see_also" },
                      ],
                }));
              }}
              onRemove={(relId) =>
                updateGuide((prev) => ({
                  ...prev,
                  related: prev.related.filter((r) => r.guide_id !== relId),
                }))
              }
              contacts={contacts}
              agencies={agencies}
              documents={documents}
              sources={sources}
              guides={allGuides.filter((g) => g.id !== guide.id)}
            />
            {guide.related.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {guide.related.map((rel) => {
                  const matched = allGuides.find((g) => g.id === rel.guide_id);
                  return (
                    <div
                      key={rel.guide_id}
                      className="inline-flex items-center gap-1.5 rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-2.5 py-1 text-xs"
                    >
                      <span className="font-medium">
                        {matched?.title || rel.guide_id}
                      </span>
                      <NativeSelect
                        aria-label={t("fields.type")}
                        value={rel.relation}
                        onChange={(e) => {
                          const nextRel = e.target.value as RelatedRelation;
                          updateGuide((prev) => ({
                            ...prev,
                            related: prev.related.map((r) =>
                              r.guide_id === rel.guide_id
                                ? { ...r, relation: nextRel }
                                : r,
                            ),
                          }));
                        }}
                        className="rounded border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-1.5 py-0.5 text-[11px]"
                      >
                        {RelatedRelationSchema.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </NativeSelect>
                      <button
                        type="button"
                        onClick={() =>
                          updateGuide((prev) => ({
                            ...prev,
                            related: prev.related.filter(
                              (r) => r.guide_id !== rel.guide_id,
                            ),
                          }))
                        }
                        aria-label={t("actions.remove")}
                        className="text-[var(--color-text-muted)] hover:text-[var(--color-semantic-danger)] cursor-pointer"
                      >
                        <Trash2 size={16} strokeWidth={1.75} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
