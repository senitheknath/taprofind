import type {
  Agency,
  Contact,
  RequiredDocument,
  SourceRef,
  UserRole,
} from '../../../shared/src/index';

export type CollectionName = 'contacts' | 'agencies' | 'documents' | 'sources';

export type EntityTypeMap = {
  contacts: Contact;
  agencies: Agency;
  documents: RequiredDocument;
  sources: SourceRef;
};

export interface UsageEntry {
  id: string;
  slug: string;
  title: string;
  status: string;
}

export interface StoredRecord<T> {
  item: T;
  revision: string;
}

export interface MediaAssetInfo {
  filename: string;
  asset: string;
  url: string;
  size: number;
  updated_at: string;
  used_in_count: number;
  used_in_guides: UsageEntry[];
}

export interface ActivityLogEntry {
  id: string;
  action:
    | 'uploaded'
    | 'created'
    | 'updated'
    | 'approved'
    | 'published'
    | 'restored'
    | 'archived'
    | 'deleted';
  entity_type: 'guide' | 'media' | 'contact' | 'agency' | 'document' | 'source';
  entity_id: string;
  title: string;
  detail: string;
  uploaded_by: string;
  role: UserRole;
  timestamp: string;
}

export interface TrashItemRecord {
  id: string;
  kind: 'guide' | 'contacts' | 'agencies' | 'documents' | 'sources' | 'media';
  title: string;
  timestamp: string;
  deleted_by: string;
}

export interface ReportsPayload {
  generated_at: string;
  uploads_activity: ActivityLogEntry[];
  missing_translations: Array<{
    id: string;
    slug: string;
    title: string;
    si_status: string;
    ta_status: string;
  }>;
  stale_contacts: Array<{
    id: string;
    label: string;
    type: string;
    value: string;
    last_verified: string;
    days_since_verified: number | null;
  }>;
  orphaned_items: {
    documents: Array<{ id: string; name: string }>;
    contacts: Array<{ id: string; label: string; type: string }>;
    agencies: Array<{ id: string; name: string }>;
    sources: Array<{ id: string; title: string }>;
  };
}

export class HttpError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
