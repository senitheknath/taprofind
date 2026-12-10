import fs from 'node:fs/promises';
import path from 'node:path';
import type { UserRole } from '../../../shared/src/index';
import { readJsonFile, resolveInsideRoot } from '../atomicFs';
import type { DataPaths } from '../paths';
import { HttpError, type ActivityLogEntry, type TrashItemRecord } from './types';

interface ParsedTrashFilename {
  kind: TrashItemRecord['kind'];
  targetDir: string;
  restoredFilename: string;
  baseName: string;
  timestamp: string;
  activityEntityType: ActivityLogEntry['entity_type'];
}

function parseTrashFilename(filename: string, paths: DataPaths): ParsedTrashFilename | null {
  const ext = path.extname(filename);
  const stem = path.basename(filename, ext);
  const parts = stem.split('--');
  if (parts.length < 3) return null;

  const rawCollection = parts[0];
  const rawStamp = parts[parts.length - 1];
  const baseName = parts.slice(1, -1).join('--');
  if (!baseName) return null;

  // Convert stamp like 2026-12-10T04-37-48-123Z back to ISO string if possible
  const isoMatch = rawStamp.match(
    /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z$/,
  );
  const timestamp = isoMatch
    ? `${isoMatch[1]}T${isoMatch[2]}:${isoMatch[3]}:${isoMatch[4]}.${isoMatch[5]}Z`
    : '';

  switch (rawCollection) {
    case 'guides':
    case 'guides-renamed':
      return {
        kind: 'guide',
        targetDir: paths.guides,
        restoredFilename: `${baseName}${ext || '.json'}`,
        baseName,
        timestamp,
        activityEntityType: 'guide',
      };
    case 'contacts':
      return {
        kind: 'contacts',
        targetDir: paths.contacts,
        restoredFilename: `${baseName}${ext || '.json'}`,
        baseName,
        timestamp,
        activityEntityType: 'contact',
      };
    case 'agencies':
      return {
        kind: 'agencies',
        targetDir: paths.agencies,
        restoredFilename: `${baseName}${ext || '.json'}`,
        baseName,
        timestamp,
        activityEntityType: 'agency',
      };
    case 'documents':
      return {
        kind: 'documents',
        targetDir: paths.documents,
        restoredFilename: `${baseName}${ext || '.json'}`,
        baseName,
        timestamp,
        activityEntityType: 'document',
      };
    case 'sources':
      return {
        kind: 'sources',
        targetDir: paths.sources,
        restoredFilename: `${baseName}${ext || '.json'}`,
        baseName,
        timestamp,
        activityEntityType: 'source',
      };
    case 'media':
      return {
        kind: 'media',
        targetDir: paths.media,
        restoredFilename: `${baseName}${ext}`,
        baseName,
        timestamp,
        activityEntityType: 'media',
      };
    default:
      return null;
  }
}

async function resolveTrashTitle(
  filePath: string,
  parsed: ParsedTrashFilename,
): Promise<string> {
  if (parsed.kind === 'media') {
    return parsed.restoredFilename;
  }
  try {
    const loaded = await readJsonFile<Record<string, unknown>>(filePath);
    const data = loaded?.data;
    if (!data) return parsed.baseName;
    if (parsed.kind === 'guide') {
      const locales = data.locales as Record<string, { title?: string }> | undefined;
      const title = locales?.['en-LK']?.title?.trim();
      if (title) return title;
      if (typeof data.service_name === 'string' && data.service_name.trim()) {
        return data.service_name.trim();
      }
      return typeof data.slug === 'string' ? data.slug : parsed.baseName;
    }
    if (parsed.kind === 'contacts') {
      const label = data.label as { en?: string } | undefined;
      return label?.en?.trim() || parsed.baseName;
    }
    if (parsed.kind === 'agencies' || parsed.kind === 'documents') {
      const name = data.name as { en?: string } | undefined;
      return name?.en?.trim() || parsed.baseName;
    }
    if (parsed.kind === 'sources') {
      return typeof data.title === 'string' && data.title.trim()
        ? data.title.trim()
        : parsed.baseName;
    }
  } catch {
    // Fall back to baseName
  }
  return parsed.baseName;
}

export interface TrashStorageDeps {
  paths: DataPaths;
  ensureInitialized: () => Promise<void>;
  rebuildIndex: () => Promise<unknown>;
  recordActivity: (entry: Omit<ActivityLogEntry, 'id' | 'timestamp'>) => Promise<unknown>;
}

export async function listTrashItems(deps: TrashStorageDeps): Promise<TrashItemRecord[]> {
  await deps.ensureInitialized();
  let entries: string[];
  try {
    entries = await fs.readdir(deps.paths.trash);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') return [];
    throw err;
  }

  const items: TrashItemRecord[] = [];
  for (const filename of entries) {
    if (filename.startsWith('.')) continue;
    const parsed = parseTrashFilename(filename, deps.paths);
    if (!parsed) continue;
    const filePath = resolveInsideRoot(deps.paths.trash, filename);
    const stat = await fs.stat(filePath).catch(() => null);
    if (!stat || !stat.isFile()) continue;
    const title = await resolveTrashTitle(filePath, parsed);
    items.push({
      id: filename,
      kind: parsed.kind,
      title,
      timestamp: parsed.timestamp || stat.mtime.toISOString(),
      deleted_by: 'local',
    });
  }

  items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  return items;
}

export async function restoreTrashEntry(
  deps: TrashStorageDeps,
  trashId: string,
  actorName: string,
  actorRole: UserRole,
): Promise<{ ok: true; restored_as: string }> {
  if (actorRole !== 'super_admin') {
    throw new HttpError(403, 'ROLE_FORBIDDEN', 'Only a Super Admin can restore items from trash.');
  }
  await deps.ensureInitialized();

  const parsed = parseTrashFilename(trashId, deps.paths);
  if (!parsed) {
    throw new HttpError(400, 'INVALID_TRASH_ID', 'Invalid trash item identifier.');
  }

  const sourcePath = resolveInsideRoot(deps.paths.trash, trashId);
  try {
    await fs.access(sourcePath);
  } catch {
    throw new HttpError(404, 'NOT_FOUND', `Trash item "${trashId}" not found.`);
  }

  const destPath = resolveInsideRoot(parsed.targetDir, parsed.restoredFilename);
  const exists = await fs
    .access(destPath)
    .then(() => true)
    .catch(() => false);
  if (exists) {
    throw new HttpError(
      409,
      'ALREADY_EXISTS',
      `An active item named "${parsed.restoredFilename}" already exists.`,
    );
  }

  const title = await resolveTrashTitle(sourcePath, parsed);
  await fs.mkdir(parsed.targetDir, { recursive: true });
  await fs.rename(sourcePath, destPath);

  if (parsed.kind === 'guide') {
    await deps.rebuildIndex();
  }

  await deps.recordActivity({
    action: 'restored',
    entity_type: parsed.activityEntityType,
    entity_id: parsed.baseName,
    title,
    detail: `Restored ${parsed.restoredFilename} from trash`,
    uploaded_by: actorName,
    role: actorRole,
  });

  return { ok: true, restored_as: parsed.restoredFilename };
}

export async function purgeTrashEntry(
  deps: TrashStorageDeps,
  trashId: string,
  actorName: string,
  actorRole: UserRole,
): Promise<{ ok: true }> {
  if (actorRole !== 'super_admin') {
    throw new HttpError(
      403,
      'ROLE_FORBIDDEN',
      'Only a Super Admin can permanently delete items from trash.',
    );
  }
  await deps.ensureInitialized();

  const parsed = parseTrashFilename(trashId, deps.paths);
  if (!parsed) {
    throw new HttpError(400, 'INVALID_TRASH_ID', 'Invalid trash item identifier.');
  }

  const sourcePath = resolveInsideRoot(deps.paths.trash, trashId);
  const title = await resolveTrashTitle(sourcePath, parsed);
  try {
    await fs.unlink(sourcePath);
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      throw new HttpError(404, 'NOT_FOUND', `Trash item "${trashId}" not found.`);
    }
    throw err;
  }

  await deps.recordActivity({
    action: 'deleted',
    entity_type: parsed.activityEntityType,
    entity_id: parsed.baseName,
    title,
    detail: `Permanently deleted ${trashId} from trash`,
    uploaded_by: actorName,
    role: actorRole,
  });

  return { ok: true };
}
