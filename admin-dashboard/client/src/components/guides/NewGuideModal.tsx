import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { FilePlus2, Sparkles } from "lucide-react";
import { GUIDE_TEMPLATES, GuideCategorySchema } from "@shared/index";
import {
  Button,
  INPUT_CLASS,
  LABEL_CLASS,
  Modal,
} from "@/components/common/UiPrimitives";
import { useNewGuideModal } from "@/hooks/useNewGuideModal";

export function NewGuideModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const {
    selectedTemplate,
    setSelectedTemplate,
    t,
    register,
    handleSubmit,
    errors,
    isSubmitting,
    onSubmit,
  } = useNewGuideModal(onClose);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t("newGuide.title")}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="new-guide-title" className={LABEL_CLASS}>
              {t("fields.title")} *
            </label>
            <Input
              id="new-guide-title"
              type="text"
              {...register("title")}
              placeholder={t("newGuide.titlePlaceholder")}
              className={INPUT_CLASS}
            />
            {errors.title && (
              <p className="mt-1 text-xs font-medium text-[var(--color-semantic-danger)]">
                {t("msg.titleRequired")}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="new-guide-service" className={LABEL_CLASS}>
              {t("fields.serviceName")}
            </label>
            <Input
              id="new-guide-service"
              type="text"
              {...register("serviceName")}
              placeholder={t("newGuide.servicePlaceholder")}
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label htmlFor="new-guide-category" className={LABEL_CLASS}>
            {t("fields.category")}
          </label>
          <NativeSelect
            id="new-guide-category"
            {...register("category")}
            className={INPUT_CLASS}
          >
            {GuideCategorySchema.options.map((cat) => (
              <option key={cat} value={cat}>
                {cat.replace("-", " ")}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div>
          <span className={LABEL_CLASS}>{t("newGuide.chooseTemplate")}</span>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {GUIDE_TEMPLATES.map((tpl) => {
              const active = selectedTemplate === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setSelectedTemplate(tpl.id)}
                  className={`rounded-[12px] border p-3 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-[var(--color-action-primary)] bg-[var(--color-action-primary-soft)]"
                      : "border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-subtle)]"
                  }`}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
                    <Sparkles
                      size={16}
                      className="text-[var(--color-action-text)]"
                      strokeWidth={1.75}
                    />
                    {t(`template.${tpl.id}` as const)}
                  </div>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSelectedTemplate("blank")}
              className={`rounded-[12px] border p-3 text-left transition-colors cursor-pointer ${
                selectedTemplate === "blank"
                  ? "border-[var(--color-action-primary)] bg-[var(--color-action-primary-soft)]"
                  : "border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-subtle)]"
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
                <FilePlus2
                  size={16}
                  className="text-[var(--color-text-secondary)]"
                  strokeWidth={1.75}
                />
                {t("newGuide.blankTitle")}
              </div>
            </button>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            {t("actions.cancel")}
          </Button>
          <Button type="submit" variant="primary" disabled={isSubmitting}>
            {isSubmitting ? t("states.creating") : t("actions.createGuide")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
