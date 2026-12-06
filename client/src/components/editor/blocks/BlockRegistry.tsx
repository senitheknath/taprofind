import type React from "react";
import { type BlockKind } from "@shared/index";
import type { BlockEditorProps } from "@/components/editor/blocks/BlockSharedTypes";
import { CalloutBlock } from "@/components/editor/blocks/CalloutBlock";
import { ContactBlock } from "@/components/editor/blocks/ContactBlock";
import { DocumentBlock } from "@/components/editor/blocks/DocumentBlock";
import { FaqBlock } from "@/components/editor/blocks/FaqBlock";
import { FeeBlock } from "@/components/editor/blocks/FeeBlock";
import { MediaBlock } from "@/components/editor/blocks/MediaBlock";
import { StepBlock } from "@/components/editor/blocks/StepBlock";

/**
 * Maps each BlockKind to its dedicated block editor component.
 * Adding a new block type only requires updating `shared/src/schemas/guide.ts`
 * (`BlockKindSchema`), registering it in `shared/src/blocks.ts`, and adding it here.
 */
export const BLOCK_COMPONENT_MAP: Record<
  BlockKind,
  React.ComponentType<BlockEditorProps>
> = {
  step: StepBlock,
  faq: FaqBlock,
  callout: CalloutBlock,
  contact: ContactBlock,
  document: DocumentBlock,
  fee: FeeBlock,
  media: MediaBlock,
};
