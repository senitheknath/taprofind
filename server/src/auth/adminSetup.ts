import fs from 'node:fs/promises';
import { resolveInsideRoot, writeJsonAtomic } from '../atomicFs';
import { hashPassword } from './credentials';

export class AdminSetupError extends Error {}

export async function initializeCredentialFile(dataRoot: string): Promise<boolean> {
  await fs.mkdir(dataRoot, { recursive: true });
  try {
    const handle = await fs.open(resolveInsideRoot(dataRoot, 'login.json'), 'wx', 0o600);
    try {
      await handle.writeFile(JSON.stringify({ version: '1.0', updated_at: new Date().toISOString(), accounts: [] }, null, 2) + '\n');
      await handle.sync();
    } finally { await handle.close(); }
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
    throw error;
  }
}

export async function createInitialAdmin(dataRoot: string, id: string, password: string): Promise<void> {
  const username = id.trim();
  if (!/^[A-Za-z0-9][A-Za-z0-9_.@-]{2,63}$/.test(username)) {
    throw new AdminSetupError('Use a user ID of 3–64 letters, digits, dots, underscores, @ or hyphens.');
  }
  if (password.normalize('NFC').length < 12 || password.length > 128 || !password.trim()) {
    throw new AdminSetupError('Choose a password between 12 and 128 characters.');
  }
  await initializeCredentialFile(dataRoot);
  const file = resolveInsideRoot(dataRoot, 'login.json');
  // Only one setup process may create the initial owner. Never replace existing credentials.
  const lockPath = resolveInsideRoot(dataRoot, 'login.json.setup.lock');
  let lock;
  try { lock = await fs.open(lockPath, 'wx', 0o600); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new AdminSetupError('Another admin setup is running. Existing credentials were left unchanged.');
    throw error;
  }
  try {
    let raw: unknown;
    try { raw = JSON.parse((await fs.readFile(file, 'utf8')).replace(/^\uFEFF/, '')); }
    catch { throw new AdminSetupError('The credential JSON could not be read. Existing contents were left unchanged.'); }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) ||
      !Array.isArray((raw as { accounts?: unknown }).accounts)) {
      throw new AdminSetupError('Expected a JSON object with an accounts array. Existing contents were left unchanged.');
    }
    const config = raw as { accounts: unknown[]; [key: string]: unknown };
    if (config.accounts.length) throw new AdminSetupError('An account already exists. Initial setup will not replace or add credentials.');
    await writeJsonAtomic(file, { ...config, updated_at: new Date().toISOString(),
      accounts: [{ id: username, name: username, role: 'super_admin', password: hashPassword(password) }],
    }, 0o600);
  } finally {
    await lock.close();
    await fs.unlink(lockPath);
  }
}
