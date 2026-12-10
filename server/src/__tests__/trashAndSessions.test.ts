import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { SessionStore } from '../auth/session';
import { createAuthenticatedTestApp, createTestGuideFixture, loginAs } from './testHelpers';

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) {
      await fs.rm(dir, { recursive: true, force: true });
    }
  }
});

describe('Local session persistence & trash API parity', () => {
  it('persists hashed sessions across SessionStore restarts and blocks HTTP access to _sessions.json', async () => {
    const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'taprofind-sess-'));
    tempDirs.push(dataDir);
    const sessionFile = path.join(dataDir, '_sessions.json');

    const storeA = new SessionStore(60_000, sessionFile);
    const { token } = storeA.create({
      username: 'admin_test',
      name: 'Test Admin',
      role: 'super_admin',
    });

    // Reload from disk in a fresh SessionStore instance (simulates server restart)
    const storeB = new SessionStore(60_000, sessionFile);
    const restored = storeB.get(token);
    expect(restored).toEqual({
      username: 'admin_test',
      name: 'Test Admin',
      role: 'super_admin',
    });

    // Raw token is never stored in plain text on disk
    const rawDisk = await fs.readFile(sessionFile, 'utf8');
    expect(rawDisk).not.toContain(token);

    // Destroy removes it from disk too
    storeB.destroy(token);
    const storeC = new SessionStore(60_000, sessionFile);
    expect(storeC.get(token)).toBeNull();

    // HTTP probing of _sessions.json is blocked
    const { app } = await createAuthenticatedTestApp(tempDirs);
    const probe = await request(app).get('/media/../_sessions.json');
    expect(probe.status).toBe(403);
  });

  it('lists, restores, and permanently deletes trashed guides with super_admin enforcement', async () => {
    const { app } = await createAuthenticatedTestApp(tempDirs);
    const superAdmin = await loginAs(app, 'admin_test', 'fixture-pass-admin');
    const regularAdmin = await loginAs(app, 'reviewer_b', 'fixture-pass-revb');

    await createTestGuideFixture(superAdmin, 'Test Admin', 'trash-parity-guide');

    // Archive (soft delete) guide to _trash
    const delRes = await superAdmin.delete('/api/guides/trash-parity-guide');
    expect(delRes.status).toBe(200);
    const trashId = delRes.body.trashed_as as string;
    expect(trashId).toMatch(/^guides--trash-parity-guide--/);

    // List trash returns the archived guide
    const listRes = await superAdmin.get('/api/trash');
    expect(listRes.status).toBe(200);
    expect(listRes.body.items).toHaveLength(1);
    expect(listRes.body.items[0]).toMatchObject({
      id: trashId,
      kind: 'guide',
      title: 'Replace a lost National Identity Card',
    });

    // Regular admin cannot restore or purge trash
    const forbiddenRestore = await regularAdmin.post(
      `/api/trash/${encodeURIComponent(trashId)}/restore`,
    );
    expect(forbiddenRestore.status).toBe(403);

    const forbiddenPurge = await regularAdmin.delete(`/api/trash/${encodeURIComponent(trashId)}`);
    expect(forbiddenPurge.status).toBe(403);

    // Super admin restores the guide
    const restoreRes = await superAdmin.post(`/api/trash/${encodeURIComponent(trashId)}/restore`);
    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.ok).toBe(true);

    // Restored guide is back in index and readable
    const getGuide = await superAdmin.get('/api/guides/trash-parity-guide');
    expect(getGuide.status).toBe(200);
    expect(getGuide.body.guide.slug).toBe('trash-parity-guide');

    // Archive again and permanently delete from trash
    const delRes2 = await superAdmin.delete('/api/guides/trash-parity-guide');
    const trashId2 = delRes2.body.trashed_as as string;
    const purgeRes = await superAdmin.delete(`/api/trash/${encodeURIComponent(trashId2)}`);
    expect(purgeRes.status).toBe(200);

    const listAfterPurge = await superAdmin.get('/api/trash');
    expect(listAfterPurge.body.items).toHaveLength(0);
  });
});
