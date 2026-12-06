import { NativeSelect } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import {
  CostTypeSchema,
  parseFriendlyAmount,
  type CostType,
} from "@shared/index";
import { useApp } from "@/contexts/appContextStore";
import { INPUT_CLASS, LABEL_CLASS } from "@/components/common/UiPrimitives";
import type { BlockEditorProps } from "@/components/editor/blocks/BlockSharedTypes";

export function FeeBlock({
  refId,
  guide,
  locale,
  onChangeGuide,
}: BlockEditorProps) {
  const { notify, t } = useApp();
  const cost = guide.costs.find((c) => c.id === refId);
  const [amountInput, setAmountInput] = useState(cost?.amount ?? "0.00");

  if (!cost) return null;

  const note = guide.locales[locale].cost_notes?.[cost.id] ?? "";

  const updateCost = (patch: Partial<typeof cost>) => {
    onChangeGuide((prev) => ({
      ...prev,
      costs: prev.costs.map((c) => (c.id === refId ? { ...c, ...patch } : c)),
    }));
  };

  const handleAmountBlur = () => {
    const parsed = parseFriendlyAmount(amountInput);
    if (!parsed) {
      notify({
        tone: "warning",
        title: t("msg.invalidAmount"),
      });
      return;
    }
    setAmountInput(parsed.amount);
    updateCost({ amount: parsed.amount, currency: parsed.currency });
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="block">
            <span className={LABEL_CLASS}>{t("fields.chargeType")}</span>
            <NativeSelect
              value={cost.type}
              onChange={(e) => updateCost({ type: e.target.value as CostType })}
              className={INPUT_CLASS}
            >
              {CostTypeSchema.options.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </NativeSelect>
          </label>
        </div>

        <div>
          <label className="block">
            <span className={LABEL_CLASS}>{t("fields.fee")} (R)</span>
            <Input
              type="text"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              onBlur={handleAmountBlur}
              placeholder="1,000"
              className={INPUT_CLASS}
            />
          </label>
          <p className="mt-0.5 text-[10px] text-[var(--color-text-muted)]">
            {cost.currency} {cost.amount}
          </p>
        </div>

        <div>
          <label className="block">
            <span className={LABEL_CLASS}>{t("fields.validFrom")}</span>
            <Input
              type="date"
              value={cost.valid_from}
              onChange={(e) => updateCost({ valid_from: e.target.value })}
              className={INPUT_CLASS}
            />
          </label>
        </div>
      </div>

      <div>
        <label className="block">
          <span className={LABEL_CLASS}>
            {t("editor.feeNote")} ({locale})
          </span>
          <Input
            type="text"
            value={note}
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
                      cost_notes: {
                        ...(prevLoc.cost_notes ?? {}),
                        [cost.id]: val,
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
    </div>
  );
}
