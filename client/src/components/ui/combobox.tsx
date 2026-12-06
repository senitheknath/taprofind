import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import type { ComponentProps } from "react";

export const Combobox = BaseCombobox.Root;
export const ComboboxInput = BaseCombobox.Input;
export const ComboboxItem = BaseCombobox.Item;
export const ComboboxList = BaseCombobox.List;

export function ComboboxPopup(
  props: ComponentProps<typeof BaseCombobox.Popup>,
) {
  return (
    <BaseCombobox.Portal>
      <BaseCombobox.Positioner sideOffset={5} className="ui-positioner">
        <BaseCombobox.Popup
          {...props}
          className="ui-popup w-[var(--anchor-width)] max-h-[min(18rem,var(--available-height))] overflow-y-auto"
        />
      </BaseCombobox.Positioner>
    </BaseCombobox.Portal>
  );
}
