import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { normalizeNfcDeep } from '../../shared/src/index';

export class PathTraversalError extends Error {
  constructor(message = 'Invalid path: access outside data directory is forbidden') {
    super(message);
    this.name = 'PathTraversalError';
  }
}

export function resolveInsideRoot(rootDir: string, ...segments: string[]): string {
  const normalizedRoot = path.resolve(rootDir);
  const resolved = path.resolve(normalizedRoot, ...segments);
  const rel = path.relative(normalizedRoot, resolved);
  if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new PathTraversalError();
  }
  return resolved;
}

async function renameWithRetry(src: string, dest: string, attempts = 5): Promise<void> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      await fs.rename(src, dest);
      return;
    } catch (err) {
      lastError = err;
      const code = (err as NodeJS.ErrnoException)?.code;
      if (code === 'EPERM' || code === 'EBUSY' || code === 'EACCES') {
        await new Promise((resolve) => setTimeout(resolve, 25 * (i + 1)));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

export async function writeBufferAtomic(targetPath: string, content: Buffer, fileMode = 0o644): Promise<void> {
  const dir = path.dirname(targetPath);
  await fs.mkdir(dir, { recursive: true });
  const tempPath = path.join(
    dir,
    `.${path.basename(targetPath)}.tmp.${process.pid}.${Date.now()}.${Math.random()
      .toString(36)
      .slice(2, 8)}`,
  );

  try {
    const handle = await fs.open(tempPath, 'w', fileMode);
    try {
      await handle.writeFile(content);
      await handle.sync();
    } finally {
      await handle.close();
    }
    await renameWithRetry(tempPath, targetPath);
  } catch (err) {
    try {
      await fs.unlink(tempPath);
    } catch {
      // ignore temp cleanup failure
    }
    throw err;
  }
}

export async function writeJsonAtomic<T>(targetPath: string, data: T, fileMode = 0o644): Promise<string> {
  const nfcData = normalizeNfcDeep(data);
  const pretty = `${JSON.stringify(nfcData, null, 2)}\n`;
  const buf = Buffer.from(pretty, 'utf8');
  await writeBufferAtomic(targetPath, buf, fileMode);
  return computeRevision(buf);
}

export async function readJsonFile<T>(
  targetPath: string,
): Promise<{ data: T; revision: string } | null> {
  try {
    const buf = await fs.readFile(targetPath);
    const parsed = JSON.parse(buf.toString('utf8')) as T;
    return {
      data: normalizeNfcDeep(parsed),
      revision: computeRevision(buf),
    };
  } catch (err) {
    if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
      return null;
    }
    throw err;
  }
}

function computeRevision(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16);
}

export async function moveFileToTrash(
  trashDir: string,
  collection: string,
  filename: string,
  sourcePath: string,
): Promise<string> {
  await fs.mkdir(trashDir, { recursive: true });
  const ext = path.extname(filename);
  const base = path.basename(filename, ext).replace(/[^a-z0-9._-]/gi, '-');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const trashName = `${collection}--${base}--${stamp}${ext}`;
  const destPath = resolveInsideRoot(trashDir, trashName);
  await renameWithRetry(sourcePath, destPath);
  return trashName;
}
