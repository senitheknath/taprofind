import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app';
import { createInitialAdmin, initializeCredentialFile } from '../auth/adminSetup';
import { isScryptHash } from '../auth/credentials';

let dataRoot: string;
beforeEach(async () => { dataRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'taprofind-admin-setup-')); });
afterEach(async () => { await fs.rm(dataRoot, { recursive: true, force: true }); });

describe('Private JSON admin setup', () => {
  it('initializes an empty locked credential file and never replaces an existing file', async () => {
    expect(await initializeCredentialFile(dataRoot)).toBe(true);
    const filename = path.join(dataRoot, 'login.json');
    const original = await fs.readFile(filename, 'utf8');
    expect(JSON.parse(original).accounts).toEqual([]);
    expect(await initializeCredentialFile(dataRoot)).toBe(false);
    expect(await fs.readFile(filename, 'utf8')).toBe(original);
    const { app } = createApp({ dataRoot, failureDelayMs: 0 });
    expect((await request(app).post('/api/auth/login').send({ username: 'admin', password: 'admin' })).status).toBe(401);
  });

  it('stores only a password hash and authenticates through the existing private server', async () => {
    const fixturePassword = 'only-a-test-fixture-password';
    await createInitialAdmin(dataRoot, 'owner_fixture', fixturePassword);
    const raw = await fs.readFile(path.join(dataRoot, 'login.json'), 'utf8');
    const account = JSON.parse(raw).accounts[0];
    expect(account).toMatchObject({ id: 'owner_fixture', role: 'super_admin' });
    expect(isScryptHash(account.password)).toBe(true);
    expect(raw).not.toContain(fixturePassword);
    const { app } = createApp({ dataRoot, failureDelayMs: 0 });
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send({ username: 'owner_fixture', password: fixturePassword });
    expect(login.status).toBe(200);
    expect(login.body).toEqual({ name: 'owner_fixture', role: 'super_admin' });
    expect((await agent.get('/api/auth/me')).status).toBe(200);
    const blockedFile = await agent.get('/login.json');
    expect(blockedFile.status).toBe(403);
    expect(blockedFile.text).not.toContain(account.password);
    expect((await agent.post('/api/auth/logout')).status).toBe(200);
    expect((await agent.get('/api/auth/me')).status).toBe(401);
  });

  it('refuses weak credentials, duplicate setup, and concurrent setup without replacing accounts', async () => {
    await expect(createInitialAdmin(dataRoot, '../bad', 'only-a-test-fixture-password')).rejects.toThrow('user ID');
    await expect(createInitialAdmin(dataRoot, 'owner_fixture', 'short')).rejects.toThrow('12 and 128');
    await expect(createInitialAdmin(dataRoot, 'owner_fixture', 'x'.repeat(129))).rejects.toThrow('12 and 128');
    await initializeCredentialFile(dataRoot);
    const results = await Promise.allSettled([
      createInitialAdmin(dataRoot, 'owner_fixture', 'only-a-test-fixture-password'),
      createInitialAdmin(dataRoot, 'other_fixture', 'another-test-fixture-password'),
    ]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const filename = path.join(dataRoot, 'login.json');
    const original = await fs.readFile(filename, 'utf8');
    await expect(createInitialAdmin(dataRoot, 'replacement', 'only-a-test-fixture-password')).rejects.toThrow('already exists');
    expect(await fs.readFile(filename, 'utf8')).toBe(original);
  });

  it('preserves malformed existing JSON and returns no credential contents in the error', async () => {
    const filename = path.join(dataRoot, 'login.json');
    const invalid = '{"private":"fixture-private-value", invalid';
    await fs.writeFile(filename, invalid);
    await expect(createInitialAdmin(dataRoot, 'owner_fixture', 'only-a-test-fixture-password')).rejects.toThrow('could not be read');
    expect(await fs.readFile(filename, 'utf8')).toBe(invalid);
  });
});
