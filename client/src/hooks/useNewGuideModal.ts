import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  GuideCategorySchema,
  createGuideFromTemplate,
  slugify,
  type GuideTemplateMeta,
} from "@shared/index";
import { ApiError, api } from "@/services/api";
import { useApp } from "@/contexts/appContextStore";

const NewGuideFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Enter a guide title of at least 3 characters"),
  serviceName: z.string().trim().optional(),
  category: GuideCategorySchema,
});

type NewGuideFormValues = z.infer<typeof NewGuideFormSchema>;

export function useNewGuideModal(onClose: () => void) {
  const [selectedTemplate, setSelectedTemplate] = useState<
    GuideTemplateMeta["id"] | "blank"
  >("apply");
  const { actor, notify, t } = useApp();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NewGuideFormValues>({
    resolver: zodResolver(NewGuideFormSchema),
    defaultValues: {
      title: "",
      serviceName: "",
      category: "identity",
    },
  });

  const onSubmit = async (values: NewGuideFormValues) => {
    try {
      const draft = createGuideFromTemplate(selectedTemplate, actor.name);
      const baseSlug = slugify(values.title);
      draft.slug = baseSlug;
      draft.category = values.category;
      draft.service_name = values.serviceName?.trim() || values.title;
      draft.locales["en-LK"].title = values.title;

      let createdSlug = baseSlug;
      try {
        const res = await api.createGuide(draft);
        createdSlug = res.guide.slug;
      } catch (err) {
        if (!(err instanceof ApiError) || err.code !== "SLUG_EXISTS") {
          throw err;
        }
        const fallbackSlug = `${baseSlug}-${draft.id.slice(-5)}`;
        draft.slug = fallbackSlug;
        const res = await api.createGuide(draft);
        createdSlug = res.guide.slug;
        notify({
          tone: "info",
          title: t("msg.slugAdjusted"),
          message: createdSlug,
        });
      }

      notify({
        tone: "success",
        title: t("msg.guideCreated"),
      });
      reset();
      onClose();
      navigate(`/guides/${createdSlug}`);
    } catch (err) {
      notify({
        tone: "error",
        title: t("msg.saveFailed", {
          item: t("citizen.guideLabel").toLowerCase(),
        }),
        message: err instanceof Error ? err.message : undefined,
      });
    }
  };

  return {
    selectedTemplate,
    setSelectedTemplate,
    t,
    register,
    handleSubmit,
    errors,
    isSubmitting,
    onSubmit,
  };
}
