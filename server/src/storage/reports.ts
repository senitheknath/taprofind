import {
  fuzzyMatchScore,
  type Agency,
  type Contact,
  type Guide,
  type RequiredDocument,
  type SourceRef,
} from '../../../shared/src/index';
import type { ActivityLogEntry, ReportsPayload, StoredRecord } from './types';

export interface ReportsDataSnapshot {
  guides: Array<StoredRecord<Guide>>;
  contacts: Array<StoredRecord<Contact>>;
  agencies: Array<StoredRecord<Agency>>;
  documents: Array<StoredRecord<RequiredDocument>>;
  sources: Array<StoredRecord<SourceRef>>;
}

export function searchSnapshot(snapshot: ReportsDataSnapshot, query: string) {
  const { guides, contacts, agencies, documents, sources } = snapshot;

  const matchList = <T>(
    rows: T[],
    getFields: (r: T) => string[],
    mapResult: (r: T, score: number) => unknown,
  ) =>
    rows
      .map((r) => ({ r, score: fuzzyMatchScore(query, getFields(r)) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => mapResult(x.r, x.score));

  return {
    guides: matchList(
      guides,
      (g) => [
        g.item.slug,
        g.item.service_name,
        g.item.locales['en-LK'].title,
        g.item.locales['en-LK'].summary,
        ...g.item.locales['en-LK'].search_terms,
        g.item.locales['si-LK'].title,
        ...g.item.locales['si-LK'].search_terms,
        g.item.locales['ta-LK'].title,
        ...g.item.locales['ta-LK'].search_terms,
      ],
      (g, score) => ({
        id: g.item.id,
        slug: g.item.slug,
        title: g.item.locales['en-LK'].title || g.item.service_name || g.item.slug,
        category: g.item.category,
        status: g.item.lifecycle.status,
        score,
      }),
    ),
    contacts: matchList(
      contacts,
      (c) => [
        c.item.label.en,
        c.item.label.si,
        c.item.label.ta,
        c.item.value,
        c.item.address.en,
        c.item.address.si,
        c.item.address.ta,
      ],
      (c, score) => ({ ...c.item, score }),
    ),
    agencies: matchList(
      agencies,
      (a) => [a.item.name.en, a.item.name.si, a.item.name.ta, a.item.hotline, a.item.website],
      (a, score) => ({ ...a.item, score }),
    ),
    documents: matchList(
      documents,
      (d) => [
        d.item.name.en,
        d.item.name.si,
        d.item.name.ta,
        d.item.where_to_get.en,
        d.item.description.en,
      ],
      (d, score) => ({ ...d.item, score }),
    ),
    sources: matchList(
      sources,
      (s) => [s.item.title, s.item.url, s.item.type],
      (s, score) => ({ ...s.item, score }),
    ),
  };
}

export function buildReportsPayload(
  snapshot: ReportsDataSnapshot,
  uploads_activity: ActivityLogEntry[],
): ReportsPayload {
  const { guides, contacts, agencies, documents, sources } = snapshot;
  const today = new Date().toISOString().slice(0, 10);
  const todayMs = Date.parse(`${today}T00:00:00Z`);

  const missing_translations: ReportsPayload['missing_translations'] = [];
  const usedDocIds = new Set<string>();
  const usedContactIds = new Set<string>();
  const usedAgencyIds = new Set<string>();
  const usedSourceIds = new Set<string>();

  for (const { item: g } of guides) {
    const title = g.locales['en-LK'].title || g.service_name || g.slug;
    g.documents.forEach((d) => usedDocIds.add(d.document_id));
    g.agency_ids.forEach((id) => usedAgencyIds.add(id));
    g.sources.forEach((id) => usedSourceIds.add(id));
    (g.contact_ids ?? []).forEach((id) => usedContactIds.add(id));
    g.steps.forEach((s) => s.contact_ids.forEach((id) => usedContactIds.add(id)));

    const siMissing = g.locales['si-LK'].status === 'missing' || !g.locales['si-LK'].title.trim();
    const taMissing = g.locales['ta-LK'].status === 'missing' || !g.locales['ta-LK'].title.trim();
    if (siMissing || taMissing) {
      missing_translations.push({
        id: g.id,
        slug: g.slug,
        title,
        si_status: g.locales['si-LK'].status,
        ta_status: g.locales['ta-LK'].status,
      });
    }
  }

  const stale_contacts: ReportsPayload['stale_contacts'] = [];
  for (const { item: c } of contacts) {
    if (c.status === 'archived') continue;
    if (!c.last_verified) {
      stale_contacts.push({
        id: c.id,
        label: c.label.en,
        type: c.type,
        value: c.value,
        last_verified: '',
        days_since_verified: null,
      });
    } else {
      const verMs = Date.parse(`${c.last_verified}T00:00:00Z`);
      const days = Math.round((todayMs - verMs) / (1000 * 60 * 60 * 24));
      if (days > 180) {
        stale_contacts.push({
          id: c.id,
          label: c.label.en,
          type: c.type,
          value: c.value,
          last_verified: c.last_verified,
          days_since_verified: days,
        });
      }
    }
  }

  return {
    generated_at: new Date().toISOString(),
    uploads_activity,
    missing_translations,
    stale_contacts,
    orphaned_items: {
      documents: documents
        .filter((d) => d.item.status !== 'archived' && !usedDocIds.has(d.item.id))
        .map((d) => ({ id: d.item.id, name: d.item.name.en })),
      contacts: contacts
        .filter((c) => c.item.status !== 'archived' && !usedContactIds.has(c.item.id))
        .map((c) => ({ id: c.item.id, label: c.item.label.en, type: c.item.type })),
      agencies: agencies
        .filter((a) => a.item.status !== 'archived' && !usedAgencyIds.has(a.item.id))
        .map((a) => ({ id: a.item.id, name: a.item.name.en })),
      sources: sources
        .filter((s) => s.item.status !== 'archived' && !usedSourceIds.has(s.item.id))
        .map((s) => ({ id: s.item.id, title: s.item.title })),
    },
  };
}
