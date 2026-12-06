import type { CSSProperties } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { BLOCK_TYPES, type BlockKind } from "@shared/index";
import { useApp } from "@/contexts/appContextStore";

export function useSortableBlockWrapper({
  sortableId,
  kind,
  stepOrder,
  draggable,
}: {
  sortableId: string;
  kind: BlockKind;
  stepOrder?: number;
  draggable: boolean;
}) {
  const { t } = useApp();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: sortableId,
    disabled: !draggable,
  });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.65 : 1,
  };

  const meta = BLOCK_TYPES.find((b) => b.kind === kind);
  const blockLabel =
    kind === "step" && stepOrder
      ? `${t("citizen.stepLabel")} ${stepOrder}`
      : (meta?.label ?? kind);
  return {
    t,
    attributes,
    listeners,
    setNodeRef,
    style,
    blockLabel,
  };
}
