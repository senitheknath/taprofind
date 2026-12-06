import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/appContextStore";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/common/UiPrimitives";
import { RichTextField } from "@/components/editor/RichTextField";
import type { BlockEditorProps } from "@/components/editor/blocks/BlockSharedTypes";

export function CalloutBlock({
  refId,
  guide,
  locale,
  onChangeGuide,
}: BlockEditorProps) {
  const { t } = useApp();
  const callout = (guide.callouts ?? []).find((c) => c.id === refId);
  if (!callout) return null;

  const content = guide.locales[locale].callouts?.[refId] ?? {
    title: "",
    body: "",
  };
  const langAttr =
    locale === "si-LK" ? "si-LK" : locale === "ta-LK" ? "ta-LK" : "en-LK";

  const updateContent = (patch: Partial<{ title: string; body: string }>) => {
    onChangeGuide((prev) => {
      const prevLoc = prev.locales[locale];
      const existing = prevLoc.callouts?.[refId] ?? { title: "", body: "" };
      return {
        ...prev,
        locales: {
          ...prev.locales,
          [locale]: {
            ...prevLoc,
            status: prevLoc.status === "missing" ? "draft" : prevLoc.status,
            callouts: {
              ...(prevLoc.callouts ?? {}),
              [refId]: { ...existing, ...patch },
            },
          },
        },
      };
    });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="block">
            <span className={LABEL_CLASS}>{t("editor.calloutStyle")}</span>
            <NativeSelect
              value={callout.kind}
              onChange={(e) =>
                onChangeGuide((prev) => ({
                  ...prev,
                  callouts: (prev.callouts ?? []).map((c) =>
                    c.id === refId
                      ? {
                          ...c,
                          kind: e.target.value as "warning" | "tip" | "info",
                        }
                      : c,
                  ),
                }))
              }
              className={INPUT_CLASS}
            >
              <option value="warning">{t("editor.calloutWarning")}</option>
              <option value="tip">{t("editor.calloutTip")}</option>
              <option value="info">{t("editor.calloutInfo")}</option>
            </NativeSelect>
          </label>
        </div>
        <div className="sm:col-span-2">
          <label className="block">
            <span className={LABEL_CLASS}>
              {t("editor.calloutHeading")} ({locale})
            </span>
            <Input
              type="text"
              lang={langAttr}
              value={content.title}
              onChange={(e) => updateContent({ title: e.target.value })}
              className={INPUT_CLASS}
            />
          </label>
        </div>
      </div>

      <div>
        <label className={LABEL_CLASS}>
          {t("editor.calloutMessage")} ({locale})
        </label>
        <RichTextField
          value={content.body}
          onChange={(md) => updateContent({ body: md })}
          lang={langAttr}
          ariaLabel={t("editor.calloutMessage")}
        />
      </div>
    </div>
  );
}
