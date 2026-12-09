import { GuideMediaImage } from "@/components/common/GuideMediaImage";
import { ImageSourceControl } from "@/components/common/ImageSourceControl";
import { Input } from "@/components/ui/input";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/common/UiPrimitives";
import type { BlockEditorProps } from "@/components/editor/blocks/BlockSharedTypes";
import { useMediaBlock } from "@/hooks/useMediaBlock";

export function MediaBlock({
  refId,
  guide,
  locale,
  onChangeGuide,
}: BlockEditorProps) {
  const { capabilities, t, uploading, mediaItem, altVal, handleSaveImage } =
    useMediaBlock({
    refId,
    guide,
    locale,
    onChangeGuide,
  });

  if (!mediaItem) return null;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4">
        {mediaItem.asset ? (
          <GuideMediaImage
            asset={mediaItem.asset}
            alt=""
            className="h-24 w-36 rounded-[10px] border border-[var(--color-border-subtle)] object-cover bg-[var(--color-bg-canvas)]"
          />
        ) : (
          <div className="flex h-24 w-36 items-center justify-center rounded-[10px] border border-dashed border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] text-xs text-[var(--color-text-muted)]">
            {t("media.noImage")}
          </div>
        )}

        {capabilities.canManageRecords && (
          <ImageSourceControl busy={uploading} onSave={handleSaveImage} />
        )}
      </div>

      <div>
        <label className="block">
          <span className={LABEL_CLASS}>
            {t("fields.altText")} ({locale}) {!mediaItem.decorative && "*"}
          </span>
          <Input
            type="text"
            disabled={mediaItem.decorative}
            value={mediaItem.decorative ? "" : altVal}
            onChange={(e) => {
              const val = e.target.value;
              onChangeGuide((prev) => {
                const prevLoc = prev.locales[locale];
                return {
                  ...prev,
                  locales: {
                    ...prev.locales,
                    [locale]: {
                      ...prevLoc,
                      status:
                        prevLoc.status === "missing" ? "draft" : prevLoc.status,
                      media_alts: {
                        ...(prevLoc.media_alts ?? {}),
                        [refId]: val,
                      },
                    },
                  },
                };
              });
            }}
            className={INPUT_CLASS}
          />
        </label>
      </div>

      <label className="inline-flex items-center gap-2 text-xs text-[var(--color-text-secondary)] cursor-pointer">
        <input
          type="checkbox"
          checked={mediaItem.decorative}
          onChange={(e) => {
            const dec = e.target.checked;
            onChangeGuide((prev) => ({
              ...prev,
              media: (prev.media ?? []).map((m) =>
                m.id === refId ? { ...m, decorative: dec } : m,
              ),
            }));
          }}
        />
        {t("fields.decorativeImage")}
      </label>
    </div>
  );
}
