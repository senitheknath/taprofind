import type { BlockKind, BlockOrderItem, Guide } from './schemas/guide';

interface BlockTypeMeta {
  kind: BlockKind;
  label: string;
  badge: string;
}

/**
 * Central block registry.
 * To add a new block type:
 * 1. Add its kind & schema to `shared/src/schemas/guide.ts`
 * 2. Register its metadata and default insertion helper here in `shared/src/blocks.ts`
 * 3. Create one block editor component in `client/src/components/editor/blocks/` and register it in `BLOCK_COMPONENT_MAP`.
 */
export const BLOCK_TYPES: readonly BlockTypeMeta[] = [
  {
    kind: 'step',
    label: 'Step',
    badge: 'Step',
  },
  {
    kind: 'document',
    label: 'Required document',
    badge: 'Document',
  },
  {
    kind: 'fee',
    label: 'Fee',
    badge: 'Fee',
  },
  {
    kind: 'callout',
    label: 'Warning or tip',
    badge: 'Warning',
  },
  {
    kind: 'contact',
    label: 'Contact',
    badge: 'Contact',
  },
  {
    kind: 'media',
    label: 'Media',
    badge: 'Image',
  },
  {
    kind: 'faq',
    label: 'Question',
    badge: 'FAQ',
  },
] as const;

export function deriveBlockOrder(guide: Guide): BlockOrderItem[] {
  if (guide.block_order && guide.block_order.length > 0) {
    // Reconcile missing items and prune stale references so block_order stays accurate
    const existingKeys = new Set<string>();
    const valid: BlockOrderItem[] = [];

    const stepIds = new Set(guide.steps.map((s) => s.id));
    const docIds = new Set(guide.documents.map((d) => d.document_id));
    const feeIds = new Set(guide.costs.map((c) => c.id));
    const calloutIds = new Set((guide.callouts ?? []).map((c) => c.id));
    const contactIds = new Set(guide.contact_ids ?? []);
    const mediaIds = new Set((guide.media ?? []).map((m) => m.id));
    const faqIds = new Set(guide.locales['en-LK'].faqs.map((f, idx) => f.id || `faq_${idx}`));

    const isPresent = (item: BlockOrderItem): boolean => {
      switch (item.kind) {
        case 'step':
          return stepIds.has(item.ref_id);
        case 'document':
          return docIds.has(item.ref_id);
        case 'fee':
          return feeIds.has(item.ref_id);
        case 'callout':
          return calloutIds.has(item.ref_id);
        case 'contact':
          return contactIds.has(item.ref_id);
        case 'media':
          return mediaIds.has(item.ref_id);
        case 'faq':
          return faqIds.has(item.ref_id);
      }
    };

    for (const item of guide.block_order) {
      const key = `${item.kind}:${item.ref_id}`;
      if (!existingKeys.has(key) && isPresent(item)) {
        existingKeys.add(key);
        valid.push(item);
      }
    }

    const appendMissing = (kind: BlockKind, ids: string[]) => {
      for (const ref_id of ids) {
        const key = `${kind}:${ref_id}`;
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          valid.push({ kind, ref_id });
        }
      }
    };

    appendMissing(
      'document',
      guide.documents.map((d) => d.document_id),
    );
    appendMissing(
      'step',
      [...guide.steps].sort((a, b) => a.order - b.order).map((s) => s.id),
    );
    appendMissing(
      'fee',
      guide.costs.map((c) => c.id),
    );
    appendMissing(
      'callout',
      (guide.callouts ?? []).map((c) => c.id),
    );
    appendMissing('contact', guide.contact_ids ?? []);
    appendMissing(
      'media',
      (guide.media ?? []).map((m) => m.id),
    );
    appendMissing(
      'faq',
      guide.locales['en-LK'].faqs.map((f, idx) => f.id || `faq_${idx}`),
    );
    return valid;
  }

  const order: BlockOrderItem[] = [];
  for (const doc of guide.documents) {
    order.push({ kind: 'document', ref_id: doc.document_id });
  }
  for (const step of [...guide.steps].sort((a, b) => a.order - b.order)) {
    order.push({ kind: 'step', ref_id: step.id });
  }
  for (const cost of guide.costs) {
    order.push({ kind: 'fee', ref_id: cost.id });
  }
  for (const callout of guide.callouts ?? []) {
    order.push({ kind: 'callout', ref_id: callout.id });
  }
  for (const ctId of guide.contact_ids ?? []) {
    order.push({ kind: 'contact', ref_id: ctId });
  }
  for (const med of guide.media ?? []) {
    order.push({ kind: 'media', ref_id: med.id });
  }
  guide.locales['en-LK'].faqs.forEach((f, idx) => {
    order.push({ kind: 'faq', ref_id: f.id || `faq_${idx}` });
  });
  return order;
}

export function resequenceGuideSteps(guide: Guide, order: BlockOrderItem[]): Guide {
  const stepPos = new Map<string, number>();
  let seq = 1;
  for (const item of order) {
    if (item.kind === 'step') {
      stepPos.set(item.ref_id, seq++);
    }
  }

  const orderedSteps = [...guide.steps]
    .sort((a, b) => (stepPos.get(a.id) ?? a.order) - (stepPos.get(b.id) ?? b.order))
    .map((step, index) => ({
      ...step,
      order: index + 1,
    }));

  return {
    ...guide,
    steps: orderedSteps,
    block_order: order,
  };
}
