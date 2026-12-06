import { Input as BaseInput } from "@base-ui/react/input";
import type { ComponentProps } from "react";
import { INPUT_CLASS } from "./fieldStyles";

export function Input({
  className,
  ...props
}: ComponentProps<typeof BaseInput>) {
  return <BaseInput {...props} className={className ?? INPUT_CLASS} />;
}
