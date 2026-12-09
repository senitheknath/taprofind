import { GuideMediaImage } from "@/components/common/GuideMediaImage";
import { ImageSourceControl } from "@/components/common/ImageSourceControl";
import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Plus, Trash2 } from "lucide-react";
import { StepActionSchema, StepChannelSchema } from "@shared/index";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/common/UiPrimitives";
import { RichTextField } from "@/components/editor/RichTextField";
import { SearchOrCreatePicker } from "@/components/editor/SearchOrCreatePicker";
import type { BlockEditorProps } from "@/components/editor/blocks/BlockSharedTypes";
import { useApp } from "@/contexts/appContextStore";
import { roleCapabilities } from "@/services/guidePermissions";
import { useStepBlock } from "@/hooks/useStepBlock";
import { StepOptionalFields } from "./StepOptionalFields";

export function StepBlock({
  refId,
  guide,
  locale,
  onChangeGuide,
  contacts,
  agencies,
  documents,
  sources,
  guides,
  onRefreshCollections,
}: BlockEditorProps) {
  const { actor } = useApp();
  const canManageRecords = roleCapabilities(actor.role).canManageRecords;
  const model = useStepBlock({ refId, guide, locale, onChangeGuide });
  if (!model) return null;
  const {
    t,
    step,
    uploading,
    locContent,
    enFallback,
    langAttr,
    updateStepField,
    updateLocaleStep,
    handleSaveImage,
  } = model;

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="block">
            <span className={LABEL_CLASS}>{t("fields.action")}</span>
            <NativeSelect
              value={step.action}
              onChange={(e) =>
                updateStepField((s) => ({
                  ...s,
                  action: e.target.value as typeof step.action,
                }))
              }
              className={INPUT_CLASS}
            >
              {StepActionSchema.options.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </NativeSelect>
          </label>
        </div>

        <div>
          <label className="block">
            <span className={LABEL_CLASS}>{t("fields.stepMethod")}</span>
            <NativeSelect
              value={step.channel}
              onChange={(e) =>
                updateStepField((s) => ({
                  ...s,
                  channel: e.target.value as typeof step.channel,
                }))
              }
              className={INPUT_CLASS}
            >
              {StepChannelSchema.options.map((c) => (
                <option key={c} value={c}>
                  {t(`stepMethod.${c}`)}
                </option>
              ))}
            </NativeSelect>
          </label>
        </div>
      </div>

      <div>
        <label className="block">
          <span className={LABEL_CLASS}>
            {t("editor.stepHeading", { order: step.order })} ({locale})
            {locale !== "en-LK" && enFallback?.title && !locContent.title && (
              <span className="ml-2 font-normal text-[var(--color-text-muted)]">
                EN: {enFallback.title}
              </span>
            )}
          </span>
          <Input
            type="text"
            lang={langAttr}
            value={locContent.title}
            onChange={(e) => updateLocaleStep({ title: e.target.value })}
            className={`${INPUT_CLASS} ${
              locale === "si-LK"
                ? "lang-si"
                : locale === "ta-LK"
                  ? "lang-ta"
                  : ""
            }`}
          />
        </label>
      </div>

      <div>
        <label className={LABEL_CLASS}>
          {t("editor.stepInstructions")} ({locale})
        </label>
        <RichTextField
          value={locContent.body}
          onChange={(md) => updateLocaleStep({ body: md })}
          lang={langAttr}
          ariaLabel={`${t("citizen.stepLabel")} ${step.order} ${t("editor.stepInstructions")}`}
          placeholder={t("editor.richPlaceholder")}
        />
      </div>

      <StepOptionalFields {...model} />

      {/* Step Contacts */}
      <SearchOrCreatePicker
        kind="contacts"
        label={t("citizen.contactsTitle")}
        selectedIds={step.contact_ids}
        onAdd={(id) =>
          updateStepField((s) => ({
            ...s,
            contact_ids: s.contact_ids.includes(id)
              ? s.contact_ids
              : [...s.contact_ids, id],
          }))
        }
        onRemove={(id) =>
          updateStepField((s) => ({
            ...s,
            contact_ids: s.contact_ids.filter((x) => x !== id),
          }))
        }
        contacts={contacts}
        agencies={agencies}
        documents={documents}
        sources={sources}
        guides={guides}
        onCreatedOrUpdated={onRefreshCollections}
      />

      {/* Step Warnings */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className={LABEL_CLASS}>
            {t("editor.stepWarnings")} ({locale})
          </label>
          <button
            type="button"
            onClick={() =>
              updateLocaleStep({ warnings: [...locContent.warnings, ""] })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text-link)] hover:underline cursor-pointer"
          >
            <Plus size={16} strokeWidth={1.75} /> {t("actions.addWarning")}
          </button>
        </div>
        {locContent.warnings.map((w, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <Input
              type="text"
              lang={langAttr}
              value={w}
              onChange={(e) => {
                const next = [...locContent.warnings];
                next[idx] = e.target.value;
                updateLocaleStep({ warnings: next });
              }}
              className={INPUT_CLASS}
            />
            <button
              type="button"
              aria-label={t("actions.remove")}
              onClick={() =>
                updateLocaleStep({
                  warnings: locContent.warnings.filter((_, j) => j !== idx),
                })
              }
              className="rounded p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-semantic-danger)] cursor-pointer"
            >
              <Trash2 size={16} strokeWidth={1.75} />
            </button>
          </div>
        ))}
      </div>

      {/* Step Media */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className={LABEL_CLASS}>{t("editor.stepImages")}</span>
          {canManageRecords && (
            <ImageSourceControl busy={uploading} onSave={handleSaveImage} />
          )}
        </div>

        {step.media.map((m, idx) => {
          const altVal = m.alt?.[locale] ?? "";
          return (
            <div
              key={`${m.asset}-${idx}`}
              className="flex flex-col gap-2 rounded-[10px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-2.5 sm:flex-row sm:items-center"
            >
              <GuideMediaImage
                asset={m.asset}
                alt=""
                className="h-14 w-20 shrink-0 rounded object-cover bg-[var(--color-bg-surface)]"
              />
              <div className="flex-1 space-y-1.5">
                <Input
                  type="text"
                  disabled={m.decorative}
                  value={m.decorative ? "" : altVal}
                  onChange={(e) => {
                    const val = e.target.value;
                    updateStepField((s) => ({
                      ...s,
                      media: s.media.map((item, j) =>
                        j === idx
                          ? {
                              ...item,
                              alt: { ...(item.alt ?? {}), [locale]: val },
                            }
                          : item,
                      ),
                    }));
                  }}
                  placeholder={t("fields.altText")}
                  className={INPUT_CLASS}
                />
                <label className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={m.decorative}
                    onChange={(e) => {
                      const dec = e.target.checked;
                      updateStepField((s) => ({
                        ...s,
                        media: s.media.map((item, j) =>
                          j === idx ? { ...item, decorative: dec } : item,
                        ),
                      }));
                    }}
                  />
                  {t("fields.decorativeImage")}
                </label>
              </div>
              <button
                type="button"
                aria-label={t("actions.remove")}
                onClick={() =>
                  updateStepField((s) => ({
                    ...s,
                    media: s.media.filter((_, j) => j !== idx),
                  }))
                }
                className="rounded p-1.5 text-[var(--color-text-muted)] hover:text-[var(--color-semantic-danger)] cursor-pointer"
              >
                <Trash2 size={16} strokeWidth={1.75} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
