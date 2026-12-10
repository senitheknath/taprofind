import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PathTraversalError,
  moveFileToTrash,
  resolveInsideRoot,
  writeJsonAtomic,
} from '../atomicFs';

const tempDirs: string[] = [];

async function makeTempDir(): Promise<string> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'taprofind-fs-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('atomicFs', () => {
  it('writes pretty UTF-8 JSON with NFC-normalized Sinhala and Tamil characters intact', async () => {
    const dir = await makeTempDir();
    const target = resolveInsideRoot(dir, 'sample.json');

    // NFD decomposed accents / Unicode string test alongside real Sinhala & Tamil
    const payload = {
      title_en: 'Cafe\u0301 Guide',
      title_si: 'ජාතික හැඳුනුම්පත',
      title_ta: 'தேசிய அடையாள அட்டை',
    };

    const rev = await writeJsonAtomic(target, payload);
    expect(rev).toHaveLength(16);

    const raw = await fs.readFile(target, 'utf8');
    expect(raw).toContain('  "title_si": "ජාතික හැඳුනුම්පත"');
    expect(raw).toContain('  "title_ta": "தேசிய அடையாள அட்டை"');
    expect(raw).not.toContain('\\u0d');
    expect(raw).not.toContain('\\u0b');
    expect(raw).toContain('Café Guide');

    const entries = await fs.readdir(dir);
    expect(entries).toEqual(['sample.json']);
  });

  it('prevents path traversal outside root directory', async () => {
    const dir = await makeTempDir();
    expect(() => resolveInsideRoot(dir, '..', 'outside.json')).toThrow(PathTraversalError);
    expect(() => resolveInsideRoot(dir, '../etc/passwd')).toThrow(PathTraversalError);
  });

  it('moves files into _trash with timestamp rather than hard-deleting', async () => {
    const dir = await makeTempDir();
    const trash = path.join(dir, '_trash');
    const target = resolveInsideRoot(dir, 'guide.json');
    await writeJsonAtomic(target, { id: 'gd_1' });

    const trashName = await moveFileToTrash(trash, 'guides', 'guide.json', target);
    expect(trashName).toMatch(/^guides--guide--.*\.json$/);

    await expect(fs.access(target)).rejects.toThrow();
    await expect(fs.access(path.join(trash, trashName))).resolves.toBeUndefined();
  });
});
