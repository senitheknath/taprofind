import fs from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { isScryptHash } from '../auth/credentials';
import {
  createAuthenticatedTestApp,
  createTestGuideFixture,
  loginAs,
  writeTestLoginFile,
} from './testHelpers';

const tempDirs: string[] = [];

afterEach(async () => {
  vi.useRealTimers();
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('Server authentication & login.json protection', () => {
  it('auto-upgrades plain-text passwords to scrypt hashes and defaults missing role to super_admin', async () => {
    const { app, dataDir, credentials } = await createAuthenticatedTestApp(tempDirs, {}, [
      { id: 'chief_test', password: 'fixture-plain-secret' },
    ]);

    const upgradedRaw = JSON.parse(
      await fs.readFile(path.join(dataDir, 'login.json'), 'utf8'),
    ) as { version: string; accounts: Array<{ id: string; password: string }> };

    expect(upgradedRaw.version).toBe('1.0');
    expect(upgradedRaw.accounts).toHaveLength(1);
    expect(upgradedRaw.accounts[0].id).toBe('chief_test');
    expect(isScryptHash(upgradedRaw.accounts[0].password)).toBe(true);
    expect(upgradedRaw.accounts[0].password).not.toContain('fixture-plain-secret');

    const agent = await loginAs(app, 'chief_test', 'fixture-plain-secret');
    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body).toEqual({ name: 'chief_test', role: 'super_admin' });

    // Simulate hand-editing login.json with a new plain-text password -> upgrades again
    await writeTestLoginFile(dataDir, [{ id: 'chief_test', password: 'fixture-updated-secret' }]);
    const reupgrade = await credentials.ensureInitialized();
    expect(reupgrade.upgradedCount).toBe(1);

    const rehashedRaw = JSON.parse(
      await fs.readFile(path.join(dataDir, 'login.json'), 'utf8'),
    ) as { accounts: Array<{ password: string }> };
    expect(isScryptHash(rehashedRaw.accounts[0].password)).toBe(true);

    const oldFail = await request(app)
      .post('/api/auth/login')
      .send({ username: 'chief_test', password: 'fixture-plain-secret' });
    expect(oldFail.status).toBe(401);

    const newAgent = await loginAs(app, 'chief_test', 'fixture-updated-secret');
    const newMe = await newAgent.get('/api/auth/me');
    expect(newMe.status).toBe(200);
  });

  it('sets HttpOnly SameSite=Strict cookie on login, returns generic error on failures, and requires JSON', async () => {
    const { app } = await createAuthenticatedTestApp(tempDirs);

    const nonJson = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'text/plain')
      .send('username=admin_test');
    expect(nonJson.status).toBe(415);

    const wrongPass = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin_test', password: 'wrong-password' });
    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body.message).toBe('Incorrect username or password');

    const unknownUser = await request(app)
      .post('/api/auth/login')
      .send({ username: 'nobody_here', password: 'wrong-password' });
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body.message).toBe('Incorrect username or password');

    const emptyBody = await request(app).post('/api/auth/login').send({ username: '', password: '' });
    expect(emptyBody.status).toBe(401);
    expect(emptyBody.body.message).toBe('Incorrect username or password');

    const ok = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin_test', password: 'fixture-pass-admin' });
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ name: 'Test Admin', role: 'super_admin' });

    const setCookieHeader = ok.headers['set-cookie']?.[0] ?? '';
    expect(setCookieHeader).toContain('taprofind_session=');
    expect(setCookieHeader).toContain('HttpOnly');
    expect(setCookieHeader).toContain('SameSite=Strict');
    expect(setCookieHeader).toContain('Path=/');
  });

  it('rate limits after 5 failed attempts per username + IP and resets on success', async () => {
    const { app } = await createAuthenticatedTestApp(tempDirs);

    for (let i = 0; i < 5; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ username: 'admin_test', password: 'bad-password' });
      expect(res.status).toBe(401);
    }

    const blocked = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin_test', password: 'fixture-pass-admin' });
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeDefined();
    expect(blocked.body.message).toMatch(/^Too many attempts\. Try again in \d+ minute/);

    // Different username is not blocked and resets its own counter on success
    await request(app)
      .post('/api/auth/login')
      .send({ username: 'publisher_c', password: 'bad-password' });
    const otherOk = await request(app)
      .post('/api/auth/login')
      .send({ username: 'publisher_c', password: 'fixture-pass-pub' });
    expect(otherOk.status).toBe(200);
  });

  it('handles session expiry and logout cleanly', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const { app } = await createAuthenticatedTestApp(tempDirs);

    const agent = await loginAs(app, 'admin_test', 'fixture-pass-admin');
    expect((await agent.get('/api/auth/me')).status).toBe(200);

    // Advance clock past the 8-hour session expiry
    vi.advanceTimersByTime(8 * 60 * 60 * 1000 + 1000);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
    expect((await agent.get('/api/guides')).status).toBe(401);

    // Fresh login then logout
    const fresh = await loginAs(app, 'admin_test', 'fixture-pass-admin');
    const logoutRes = await fresh.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);
    expect((await fresh.get('/api/auth/me')).status).toBe(401);
    expect((await fresh.get('/api/guides')).status).toBe(401);
  });

  it('requires authentication on all protected API and /media routes while keeping /api/health public', async () => {
    const { app } = await createAuthenticatedTestApp(tempDirs);

    expect((await request(app).get('/api/health')).status).toBe(200);
    expect((await request(app).get('/api/auth/me')).status).toBe(401);

    const protectedGets = [
      '/api/guides',
      '/api/contacts',
      '/api/agencies',
      '/api/documents',
      '/api/sources',
      '/api/media',
      '/api/search?q=nic',
      '/api/reports',
      '/media/nonexistent.png',
    ];
    for (const route of protectedGets) {
      const res = await request(app).get(route);
      expect(res.status, `GET ${route} should be 401`).toBe(401);
    }

    expect((await request(app).post('/api/auth/logout')).status).toBe(401);
    expect((await request(app).post('/api/guides').send({})).status).toBe(401);
    expect((await request(app).post('/api/contacts').send({})).status).toBe(401);
  });

  it('takes actor identity solely from session and ignores x-actor-* headers', async () => {
    const { app } = await createAuthenticatedTestApp(tempDirs);

    const agent = await loginAs(app, 'author_only', 'fixture-pass-auth');
    const validPng = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000000020001e221bc330000000049454e44ae426082',
      'hex',
    );
    const uploadRes = await agent
      .post('/api/media')
      .set('x-actor-name', 'Spoofed Super Admin')
      .set('x-actor-role', 'super_admin')
      .attach('file', validPng, { filename: 'check.png', contentType: 'image/png' });
    expect(uploadRes.status).toBe(201);

    const reports = await agent.get('/api/reports');
    expect(reports.body.uploads_activity[0]).toMatchObject({
      uploaded_by: 'Junior Author',
      role: 'author',
    });

    // Author cannot publish even with spoofed x-actor-role header
    const adminAgent = await loginAs(app, 'admin_test', 'fixture-pass-admin');
    await createTestGuideFixture(adminAgent, 'Test Admin');

    const pubRes = await agent
      .post('/api/guides/replace-lost-national-id/publish')
      .set('x-actor-name', 'Spoofed Admin')
      .set('x-actor-role', 'super_admin');
    expect(pubRes.status).toBe(403);
  });

  it('never exposes login.json through API routes, media traversal, search, or reports', async () => {
    const { app } = await createAuthenticatedTestApp(tempDirs);
    const agent = await loginAs(app, 'admin_test', 'fixture-pass-admin');

    const blockedPaths = [
      '/media/../login.json',
      '/media/%2e%2e/login.json',
      '/api/login',
      '/api/login.json',
      '/login.json',
    ];
    for (const p of blockedPaths) {
      const res = await agent.get(p);
      expect([403, 404]).toContain(res.status);
      expect(JSON.stringify(res.body) + res.text).not.toContain('accounts');
    }

    const searchRes = await agent.get('/api/search?q=login');
    expect(searchRes.status).toBe(200);
    expect(JSON.stringify(searchRes.body)).not.toContain('scrypt:');

    const reportsRes = await agent.get('/api/reports');
    expect(reportsRes.status).toBe(200);
    expect(JSON.stringify(reportsRes.body)).not.toContain('scrypt:');
  });
});
