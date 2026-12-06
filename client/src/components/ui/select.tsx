import { Select as BaseSelect } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";
import { INPUT_CLASS } from "./fieldStyles";

interface SelectOption<V extends string> {
  value: V;
  label: string;
}

interface SelectProps<V extends string> {
  items: readonly SelectOption<V>[];
  value: V;
  onChange: (value: V) => void;
  label: string;
}

export function Select<V extends string>({
  items,
  value,
  onChange,
  label,
}: SelectProps<V>) {
  return (
    <BaseSelect.Root
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <BaseSelect.Trigger
        aria-label={label}
        className={
          INPUT_CLASS + " flex items-center justify-between gap-2 text-left"
        }
      >
        <BaseSelect.Value className="truncate" />
        <ChevronDown
          size={16}
          strokeWidth={1.75}
          className="shrink-0 text-[var(--color-text-muted)]"
        />
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          sideOffset={5}
          alignItemWithTrigger={false}
          className="ui-positioner"
        >
          <BaseSelect.Popup className="ui-popup max-h-[var(--available-height)] min-w-[var(--anchor-width)] overflow-y-auto">
            {items.map((item) => (
              <BaseSelect.Item
                key={item.value}
                value={item.value}
                className="ui-option"
              >
                <BaseSelect.ItemText>{item.label}</BaseSelect.ItemText>
                <BaseSelect.ItemIndicator>
                  <Check size={16} strokeWidth={1.75} />
                </BaseSelect.ItemIndicator>
              </BaseSelect.Item>
            ))}
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}

// Native fields preserve browser validation and form registration for existing forms.
export function NativeSelect({
  className = INPUT_CLASS,
  ...props
}: ComponentProps<"select">) {
  return <select {...props} className={className} />;
}
