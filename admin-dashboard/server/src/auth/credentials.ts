import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { UserRoleSchema, type UserRole } from '../../../shared/src/index';
import { resolveInsideRoot, writeJsonAtomic } from '../atomicFs';

const SCRYPT_PREFIX = 'scrypt';
const SALT_BYTES = 16;
const KEY_LEN = 64;
const SCRYPT_HASH_REGEX = /^scrypt:[0-9a-f]{32}:[0-9a-f]{128}$/i;

interface AuthenticatedAccount {
  username: string;
  name: string;
  role: UserRole;
  passwordHash: string;
}

interface RawAccountRecord {
  username?: unknown;
  id?: unknown;
  password?: unknown;
  name?: unknown;
  displayName?: unknown;
  role?: unknown;
  [key: string]: unknown;
}

export function isScryptHash(value: string): boolean {
  return SCRYPT_HASH_REGEX.test(value);
}

export function hashPassword(password: string): string {
  const normalized = password.normalize('NFC');
  const saltHex = crypto.randomBytes(SALT_BYTES).toString('hex');
  const derivedHex = crypto.scryptSync(normalized, saltHex, KEY_LEN).toString('hex');
  return `${SCRYPT_PREFIX}:${saltHex}:${derivedHex}`;
}

function verifyScryptPassword(password: string, storedHash: string): boolean {
  if (!isScryptHash(storedHash)) return false;
  const [, saltHex, expectedHex] = storedHash.split(':');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const derivedBuf = crypto.scryptSync(password.normalize('NFC'), saltHex, KEY_LEN);
  if (derivedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

const DUMMY_SCRYPT_HASH = hashPassword('taprofind-constant-time-dummy');

function extractAccountsList(raw: unknown): RawAccountRecord[] | null {
  if (Array.isArray(raw)) {
    return raw as RawAccountRecord[];
  }
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.accounts)) {
      return obj.accounts as RawAccountRecord[];
    }
    if (Array.isArray(obj.users)) {
      return obj.users as RawAccountRecord[];
    }
    if (typeof obj.username === 'string' || typeof obj.id === 'string') {
      return [obj as RawAccountRecord];
    }
  }
  return null;
}

function resolveUsername(record: RawAccountRecord): string {
  if (typeof record.username === 'string' && record.username.trim()) {
    return record.username.trim();
  }
  if (typeof record.id === 'string' && record.id.trim()) {
    return record.id.trim();
  }
  return '';
}

function resolveDisplayName(record: RawAccountRecord, fallbackUsername: string): string {
  if (typeof record.name === 'string' && record.name.trim()) {
    return record.name.trim();
  }
  if (typeof record.displayName === 'string' && record.displayName.trim()) {
    return record.displayName.trim();
  }
  return fallbackUsername;
}

function resolveRole(record: RawAccountRecord): UserRole {
  const parsed = UserRoleSchema.safeParse(record.role);
  return parsed.success ? parsed.data : 'super_admin';
}

export class CredentialStore {
  private readonly loginFilePath: string;
  private accountsByUsername = new Map<string, AuthenticatedAccount>();
  private lastMtimeMs: number | null = null;
  private loadPromise: Promise<{ upgradedCount: number }> | null = null;

  constructor(dataRoot: string) {
    this.loginFilePath = resolveInsideRoot(dataRoot, 'login.json');
  }

  /**
   * Loads login.json and atomically hashes any plain-text passwords with scrypt.
   */
  async ensureInitialized(): Promise<{ upgradedCount: number }> {
    try {
      const stat = await fs.stat(this.loginFilePath);
      if (this.lastMtimeMs !== null && stat.mtimeMs === this.lastMtimeMs) {
        return { upgradedCount: 0 };
      }
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
        this.accountsByUsername.clear();
        this.lastMtimeMs = null;
        return { upgradedCount: 0 };
      }
      throw err;
    }

    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = this.reloadAndUpgrade().finally(() => {
      this.loadPromise = null;
    });
    return this.loadPromise;
  }

  private async reloadAndUpgrade(): Promise<{ upgradedCount: number }> {
    let rawText: string;
    try {
      rawText = await fs.readFile(this.loginFilePath, 'utf8');
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
        this.accountsByUsername.clear();
        this.lastMtimeMs = null;
        return { upgradedCount: 0 };
      }
      throw err;
    }

    const parsed = JSON.parse(rawText.replace(/^\uFEFF/, '')) as unknown;
    const extracted = extractAccountsList(parsed);
    if (!extracted) {
      this.accountsByUsername.clear();
      const stat = await fs.stat(this.loginFilePath);
      this.lastMtimeMs = stat.mtimeMs;
      return { upgradedCount: 0 };
    }

    let upgradedCount = 0;
    const nextAccounts = new Map<string, AuthenticatedAccount>();

    for (const entry of extracted) {
      if (!entry || typeof entry !== 'object') continue;
      const username = resolveUsername(entry);
      if (!username || typeof entry.password !== 'string' || !entry.password) continue;

      let passwordHash = entry.password;
      if (!isScryptHash(passwordHash)) {
        passwordHash = hashPassword(passwordHash);
        entry.password = passwordHash;
        upgradedCount++;
      }

      nextAccounts.set(username.toLowerCase(), {
        username,
        name: resolveDisplayName(entry, username),
        role: resolveRole(entry),
        passwordHash,
      });
    }

    if (upgradedCount > 0) {
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const top = parsed as Record<string, unknown>;
        if ('updated_at' in top) {
          top.updated_at = new Date().toISOString();
        }
      }
      await writeJsonAtomic(this.loginFilePath, parsed, 0o600);
      console.log(
        `[Taprofind Auth] Upgraded ${upgradedCount} plain-text password(s) in login.json to scrypt hashes.`,
      );
    }

    const stat = await fs.stat(this.loginFilePath);
    this.lastMtimeMs = stat.mtimeMs;
    this.accountsByUsername = nextAccounts;
    return { upgradedCount };
  }

  async verify(
    username: string,
    password: string,
  ): Promise<{ username: string; name: string; role: UserRole } | null> {
    await this.ensureInitialized();
    const key = username.trim().toLowerCase();
    const account = this.accountsByUsername.get(key);

    if (!account) {
      // Perform constant-work scrypt comparison even when user does not exist
      verifyScryptPassword(password, DUMMY_SCRYPT_HASH);
      return null;
    }

    const ok = verifyScryptPassword(password, account.passwordHash);
    if (!ok) {
      return null;
    }

    return {
      username: account.username,
      name: account.name,
      role: account.role,
    };
  }
}
