import {
  createId,
  deriveBlockOrder,
  resequenceGuideSteps,
  type BlockKind,
  type BlockOrderItem,
  type Guide,
} from "@shared/index";

export function addBlockToGuide(
  guide: Guide,
  kind: BlockKind,
): { guide: Guide; refId: string } {
  const currentOrder = deriveBlockOrder(guide);
  const today = new Date().toISOString().slice(0, 10);

  switch (kind) {
    case "step": {
      const id = createId("step");
      const nextOrder: BlockOrderItem[] = [
        ...currentOrder,
        { kind: "step", ref_id: id },
      ];
      const nextGuide = resequenceGuideSteps(
        {
          ...guide,
          steps: [
            ...guide.steps,
            {
              id,
              order: guide.steps.length + 1,
              action: "prepare",
              channel: "online",
              link: null,
              contact_ids: [],
              cost: null,
              duration: null,
              media: [],
            },
          ],
          locales: {
            ...guide.locales,
            "en-LK": {
              ...guide.locales["en-LK"],
              steps: {
                ...guide.locales["en-LK"].steps,
                [id]: { title: "", body: "", warnings: [] },
              },
            },
          },
        },
        nextOrder,
      );
      return { guide: nextGuide, refId: id };
    }

    case "faq": {
      const id = createId("faq");
      const nextOrder: BlockOrderItem[] = [
        ...currentOrder,
        { kind: "faq", ref_id: id },
      ];
      return {
        refId: id,
        guide: {
          ...guide,
          block_order: nextOrder,
          locales: {
            ...guide.locales,
            "en-LK": {
              ...guide.locales["en-LK"],
              faqs: [...guide.locales["en-LK"].faqs, { id, q: "", a: "" }],
            },
          },
        },
      };
    }

    case "callout": {
      const id = createId("callout");
      const nextOrder: BlockOrderItem[] = [
        ...currentOrder,
        { kind: "callout", ref_id: id },
      ];
      return {
        refId: id,
        guide: {
          ...guide,
          callouts: [...(guide.callouts ?? []), { id, kind: "warning" }],
          block_order: nextOrder,
          locales: {
            ...guide.locales,
            "en-LK": {
              ...guide.locales["en-LK"],
              callouts: {
                ...(guide.locales["en-LK"].callouts ?? {}),
                [id]: { title: "", body: "" },
              },
            },
          },
        },
      };
    }

    case "contact": {
      const id = `ct_unassigned_${Date.now().toString(36)}`;
      const nextOrder: BlockOrderItem[] = [
        ...currentOrder,
        { kind: "contact", ref_id: id },
      ];
      return {
        refId: id,
        guide: {
          ...guide,
          contact_ids: [...(guide.contact_ids ?? []), id],
          block_order: nextOrder,
        },
      };
    }

    case "document": {
      const id = `doc_unassigned_${Date.now().toString(36)}`;
      const nextOrder: BlockOrderItem[] = [
        ...currentOrder,
        { kind: "document", ref_id: id },
      ];
      return {
        refId: id,
        guide: {
          ...guide,
          documents: [
            ...guide.documents,
            { document_id: id, requirement: "required", note_key: null },
          ],
          block_order: nextOrder,
        },
      };
    }

    case "fee": {
      const id = createId("cost");
      const nextOrder: BlockOrderItem[] = [
        ...currentOrder,
        { kind: "fee", ref_id: id },
      ];
      return {
        refId: id,
        guide: {
          ...guide,
          costs: [
            ...guide.costs,
            {
              id,
              type: "fee",
              amount: "0.00",
              currency: "LKR",
              valid_from: today,
              valid_to: null,
            },
          ],
          block_order: nextOrder,
        },
      };
    }

    case "media": {
      const id = createId("media");
      const nextOrder: BlockOrderItem[] = [
        ...currentOrder,
        { kind: "media", ref_id: id },
      ];
      return {
        refId: id,
        guide: {
          ...guide,
          media: [...(guide.media ?? []), { id, asset: "", decorative: false }],
          block_order: nextOrder,
        },
      };
    }
  }
}

export function deleteBlockFromGuide(
  guide: Guide,
  kind: BlockKind,
  refId: string,
): Guide {
  const currentOrder = deriveBlockOrder(guide).filter(
    (b) => !(b.kind === kind && b.ref_id === refId),
  );

  switch (kind) {
    case "step": {
      const removeStepText = (
        stepsMap: (typeof guide.locales)["en-LK"]["steps"],
      ) => {
        const copy = { ...stepsMap };
        delete copy[refId];
        return copy;
      };
      return resequenceGuideSteps(
        {
          ...guide,
          steps: guide.steps.filter((s) => s.id !== refId),
          locales: {
            "en-LK": {
              ...guide.locales["en-LK"],
              steps: removeStepText(guide.locales["en-LK"].steps),
            },
            "si-LK": {
              ...guide.locales["si-LK"],
              steps: removeStepText(guide.locales["si-LK"].steps),
            },
            "ta-LK": {
              ...guide.locales["ta-LK"],
              steps: removeStepText(guide.locales["ta-LK"].steps),
            },
          },
        },
        currentOrder,
      );
    }

    case "faq":
      return {
        ...guide,
        block_order: currentOrder,
        locales: {
          "en-LK": {
            ...guide.locales["en-LK"],
            faqs: guide.locales["en-LK"].faqs.filter(
              (f, i) => (f.id || `faq_${i}`) !== refId,
            ),
          },
          "si-LK": {
            ...guide.locales["si-LK"],
            faqs: guide.locales["si-LK"].faqs.filter(
              (f, i) => (f.id || `faq_${i}`) !== refId,
            ),
          },
          "ta-LK": {
            ...guide.locales["ta-LK"],
            faqs: guide.locales["ta-LK"].faqs.filter(
              (f, i) => (f.id || `faq_${i}`) !== refId,
            ),
          },
        },
      };

    case "callout":
      return {
        ...guide,
        callouts: (guide.callouts ?? []).filter((c) => c.id !== refId),
        block_order: currentOrder,
      };

    case "contact":
      return {
        ...guide,
        contact_ids: (guide.contact_ids ?? []).filter((id) => id !== refId),
        block_order: currentOrder,
      };

    case "document":
      return {
        ...guide,
        documents: guide.documents.filter((d) => d.document_id !== refId),
        block_order: currentOrder,
      };

    case "fee":
      return {
        ...guide,
        costs: guide.costs.filter((c) => c.id !== refId),
        block_order: currentOrder,
      };

    case "media":
      return {
        ...guide,
        media: (guide.media ?? []).filter((m) => m.id !== refId),
        block_order: currentOrder,
      };
  }
}
