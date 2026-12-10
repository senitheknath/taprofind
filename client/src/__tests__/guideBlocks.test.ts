import { describe, expect, it } from "vitest";
import { createGuideFromTemplate, type BlockKind } from "@shared/index";
import { addBlockToGuide, deleteBlockFromGuide } from "../services/guideBlocks";

describe("guideBlocks mutations", () => {
  it("adds and deletes every block kind while keeping block_order and steps consistent", () => {
    const base = createGuideFromTemplate("apply", "Test Author");
    const initialSteps = base.steps.length;

    const kinds: BlockKind[] = [
      "step",
      "faq",
      "callout",
      "contact",
      "document",
      "fee",
      "media",
    ];

    let guide = base;
    const added: Array<{ kind: BlockKind; refId: string }> = [];

    for (const kind of kinds) {
      const res = addBlockToGuide(guide, kind);
      guide = res.guide;
      added.push({ kind, refId: res.refId });
      expect(
        guide.block_order?.some(
          (b) => b.kind === kind && b.ref_id === res.refId,
        ),
      ).toBe(true);
    }

    expect(guide.steps).toHaveLength(initialSteps + 1);
    expect(guide.steps.map((s) => s.order)).toEqual(
      guide.steps.map((_, i) => i + 1),
    );
    expect(guide.callouts?.length).toBeGreaterThanOrEqual(1);
    expect(guide.media?.length).toBeGreaterThanOrEqual(1);
    expect(guide.costs.length).toBeGreaterThanOrEqual(1);

    for (const item of added) {
      guide = deleteBlockFromGuide(guide, item.kind, item.refId);
      expect(
        guide.block_order?.some(
          (b) => b.kind === item.kind && b.ref_id === item.refId,
        ),
      ).toBe(false);
    }

    expect(guide.steps).toHaveLength(initialSteps);
    expect(guide.steps.map((s) => s.order)).toEqual(
      guide.steps.map((_, i) => i + 1),
    );
  });
});
