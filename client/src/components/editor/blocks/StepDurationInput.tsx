import { useId, useState, type Ref } from "react";
import { formatDurationRange } from "@shared/index";
import {
  EMPTY_STEP_DURATION,
  getStepDurationFields,
  parseStepDurationFields,
  STEP_DURATION_UNITS,
  type StepDuration,
  type StepDurationFields,
} from "@shared/stepDuration";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/common/UiPrimitives";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/select";
import { useApp } from "@/contexts/appContextStore";

function durationKey(duration: StepDuration | null): string {
  return duration ? duration.min + "/" + duration.max : "";
}

export function StepDurationInput({
  duration,
  onChange,
  inputRef,
}: {
  duration: StepDuration | null;
  onChange: (duration: StepDuration | null) => void;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const { t } = useApp();
  const hintId = useId();
  const [edit, setEdit] = useState<{
    key: string;
    fields: StepDurationFields;
  }>();
  const key = durationKey(duration);
  const savedFields = getStepDurationFields(duration);
  const fields =
    edit?.key === key ? edit.fields : (savedFields ?? EMPTY_STEP_DURATION);
  const invalid = parseStepDurationFields(fields) === undefined;
  const showSaved = duration !== null && savedFields === null;

  function update(fields: StepDurationFields) {
    const parsed = parseStepDurationFields(fields);
    const next =
      parsed === undefined || (parsed === null && showSaved)
        ? duration
        : parsed;
    const nextKey = durationKey(next);
    setEdit({ key: nextKey, fields });
    if (nextKey !== key) onChange(next);
  }

  return (
    <fieldset
      className="min-w-0 flex-1"
      aria-describedby={invalid || showSaved ? hintId : undefined}
    >
      <legend className={LABEL_CLASS}>{t("fields.duration")}</legend>
      <div className="grid min-w-0 grid-cols-2 items-end gap-2 min-[400px]:grid-cols-3">
        <label className="min-w-0">
          <span className={LABEL_CLASS}>{t("fields.durationMin")}</span>
          <Input
            ref={inputRef}
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            className={INPUT_CLASS}
            value={fields.min}
            aria-invalid={invalid || undefined}
            onChange={(event) => update({ ...fields, min: event.target.value })}
          />
        </label>
        <label className="min-w-0">
          <span className={LABEL_CLASS}>{t("fields.durationMax")}</span>
          <Input
            type="number"
            min="0"
            step="any"
            inputMode="decimal"
            className={INPUT_CLASS}
            value={fields.max}
            aria-invalid={invalid || undefined}
            onChange={(event) => update({ ...fields, max: event.target.value })}
          />
        </label>
        <label className="col-span-2 min-w-0 min-[400px]:col-span-1">
          <span className={LABEL_CLASS}>{t("fields.durationUnit")}</span>
          <NativeSelect
            className={INPUT_CLASS}
            value={fields.unit}
            onChange={(event) => {
              const unit = STEP_DURATION_UNITS.find(
                (item) => item === event.target.value,
              );
              if (unit) update({ ...fields, unit });
            }}
          >
            {STEP_DURATION_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {t(`durationUnit.${unit}`)}
              </option>
            ))}
          </NativeSelect>
        </label>
      </div>
      {(invalid || showSaved) && (
        <p
          id={hintId}
          className="mt-2 text-xs text-[var(--color-text-secondary)]"
          aria-live="polite"
        >
          {invalid
            ? t("msg.invalidStepDuration")
            : t("fields.savedDuration", {
                duration: formatDurationRange(duration),
              })}
        </p>
      )}
    </fieldset>
  );
}
