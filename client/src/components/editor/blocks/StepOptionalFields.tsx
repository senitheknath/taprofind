import { useEffect, useId, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import {
  Button,
  INPUT_CLASS,
  LABEL_CLASS,
} from "@/components/common/UiPrimitives";
import { Input } from "@/components/ui/input";
import type { useStepBlock } from "@/hooks/useStepBlock";
import { StepDurationInput } from "./StepDurationInput";

type StepModel = NonNullable<ReturnType<typeof useStepBlock>>;
const FIELD_ORDER = ["link", "cost", "duration"] as const;
type OptionalField = (typeof FIELD_ORDER)[number];

export function StepOptionalFields({
  t,
  step,
  updateStepField,
  costDraft,
  setCostDraft,
  handleCostBlur,
}: StepModel) {
  const choiceId = useId();
  const chooserButton = useRef<HTMLButtonElement>(null);
  const newFieldInput = useRef<HTMLInputElement>(null);
  const [chooserOpen, setChooserOpen] = useState(false);
  const [added, setAdded] = useState(() =>
    FIELD_ORDER.filter((field) => step[field]),
  );
  const [focusField, setFocusField] = useState<OptionalField | null>(null);
  const labels = {
    link: t("fields.officialLink"),
    cost: t("fields.fee") + " (R)",
    duration: t("fields.duration"),
  };
  const visible = FIELD_ORDER.filter(
    (field) => step[field] || added.includes(field),
  );
  const available = FIELD_ORDER.filter((field) => !visible.includes(field));

  useEffect(() => {
    if (focusField) {
      newFieldInput.current?.focus();
      setFocusField(null);
    }
  }, [focusField]);

  const removeField = (field: OptionalField) => {
    setAdded((current) => current.filter((item) => item !== field));
    updateStepField((current) => ({ ...current, [field]: null }));
    if (field === "cost") setCostDraft("");
    chooserButton.current?.focus();
  };

  const inputProps = {
    link: {
      type: "url",
      value: step.link?.url ?? "",
      placeholder: "https://gov.lk",
      onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
        const url = event.target.value;
        updateStepField((current) => ({
          ...current,
          link: url.trim()
            ? { url: url.trim(), kind: current.link?.kind ?? "official" }
            : null,
        }));
      },
    },
    cost: {
      value: costDraft,
      placeholder: "1,000",
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        setCostDraft(event.target.value),
      onBlur: handleCostBlur,
    },
  };

  return (
    <div className="space-y-2">
      <Button
        ref={chooserButton}
        size="sm"
        variant="secondary"
        disabled={available.length === 0}
        aria-expanded={chooserOpen}
        aria-controls={choiceId}
        onClick={() => setChooserOpen((open) => !open)}
      >
        <Plus size={16} strokeWidth={1.75} />
        {t("actions.addStepDetail")}
      </Button>
      <div
        id={choiceId}
        hidden={!chooserOpen}
        className="flex flex-wrap gap-1.5"
      >
        {available.map((field) => (
          <Button
            key={field}
            size="sm"
            variant="ghost"
            onClick={() => {
              setAdded((current) => [...current, field]);
              setChooserOpen(false);
              setFocusField(field);
            }}
          >
            {labels[field]}
          </Button>
        ))}
      </div>
      {visible.length > 0 && (
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          {visible.map((field) => (
            <div
              key={field}
              className={
                field === "duration"
                  ? "col-span-full flex min-w-0 items-end gap-1"
                  : "flex min-w-0 items-end gap-1"
              }
            >
              {field === "duration" ? (
                <StepDurationInput
                  duration={step.duration}
                  inputRef={focusField === field ? newFieldInput : undefined}
                  onChange={(duration) =>
                    updateStepField((current) => ({ ...current, duration }))
                  }
                />
              ) : (
                <label className="block min-w-0 flex-1">
                  <span className={LABEL_CLASS}>{labels[field]}</span>
                  <Input
                    ref={focusField === field ? newFieldInput : undefined}
                    className={INPUT_CLASS}
                    {...inputProps[field]}
                  />
                </label>
              )}
              <Button
                size="sm"
                variant="ghost"
                aria-label={t("actions.removeStepDetail", {
                  detail: labels[field],
                })}
                onClick={() => removeField(field)}
                className="h-9 px-2"
              >
                <X size={16} strokeWidth={1.75} />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
