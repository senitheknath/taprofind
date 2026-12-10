import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response } from 'express';
import type { UserRole } from '../../../shared/src/index';

const SESSION_COOKIE_NAME = 'taprofind_session';
const DEFAULT_SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export interface SessionUser {
  username: string;
  name: string;
  role: UserRole;
}

interface SessionRecord {
  user: SessionUser;
  expiresAt: number;
}

interface PersistedSessionsFile {
  version: 1;
  sessions: Record<string, SessionRecord>;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

export class SessionStore {
  private readonly sessions = new Map<string, SessionRecord>();
  private readonly ttlMs: number;
  private readonly persistPath: string | null;

  constructor(ttlMs = DEFAULT_SESSION_TTL_MS, persistPath?: string) {
    this.ttlMs = ttlMs;
    this.persistPath = persistPath ? path.resolve(persistPath) : null;
    if (this.persistPath) {
      this.loadFromDisk();
    }
  }

  private loadFromDisk(): void {
    if (!this.persistPath) return;
    try {
      const raw = fs.readFileSync(this.persistPath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedSessionsFile>;
      if (!parsed || typeof parsed !== 'object' || !parsed.sessions) return;
      const now = Date.now();
      for (const [key, record] of Object.entries(parsed.sessions)) {
        if (
          record &&
          typeof record.expiresAt === 'number' &&
          record.expiresAt > now &&
          record.user &&
          typeof record.user.username === 'string' &&
          typeof record.user.name === 'string' &&
          typeof record.user.role === 'string'
        ) {
          this.sessions.set(key, record);
        }
      }
    } catch {
      // Missing or corrupt session file starts clean
    }
  }

  private saveToDisk(): void {
    if (!this.persistPath) return;
    const now = Date.now();
    const active: Record<string, SessionRecord> = {};
    for (const [key, record] of this.sessions) {
      if (record.expiresAt > now) {
        active[key] = record;
      }
    }
    const payload: PersistedSessionsFile = { version: 1, sessions: active };
    const dir = path.dirname(this.persistPath);
    const tempPath = path.join(
      dir,
      `.${path.basename(this.persistPath)}.tmp.${process.pid}.${Date.now()}.${Math.random()
        .toString(36)
        .slice(2, 8)}`,
    );
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(tempPath, `${JSON.stringify(payload, null, 2)}\n`, {
        encoding: 'utf8',
        mode: 0o600,
      });
      fs.renameSync(tempPath, this.persistPath);
    } catch {
      try {
        fs.unlinkSync(tempPath);
      } catch {
        // ignore cleanup failure
      }
    }
  }

  create(user: SessionUser): { token: string; expiresAt: number } {
    this.pruneExpired();
    const token = crypto.randomBytes(32).toString('base64url');
    const expiresAt = Date.now() + this.ttlMs;
    this.sessions.set(hashToken(token), { user, expiresAt });
    this.saveToDisk();
    return { token, expiresAt };
  }

  private pruneExpired(now = Date.now()): void {
    if (this.sessions.size < 256) return;
    for (const [key, record] of this.sessions) {
      if (now >= record.expiresAt) {
        this.sessions.delete(key);
      }
    }
  }

  get(token: string): SessionUser | null {
    if (!token) return null;
    const key = hashToken(token);
    const record = this.sessions.get(key);
    if (!record) return null;
    if (Date.now() >= record.expiresAt) {
      this.sessions.delete(key);
      this.saveToDisk();
      return null;
    }
    return record.user;
  }

  destroy(token: string): void {
    if (!token) return;
    if (this.sessions.delete(hashToken(token))) {
      this.saveToDisk();
    }
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const out: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!name) continue;
    try {
      out[name] = decodeURIComponent(rawVal);
    } catch {
      out[name] = rawVal;
    }
  }
  return out;
}

export function getSessionTokenFromRequest(req: Request): string | null {
  const cookies = parseCookies(req.header('cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  return token && token.length > 0 ? token : null;
}

export function setSessionCookie(
  res: Response,
  token: string,
  ttlMs = DEFAULT_SESSION_TTL_MS,
): void {
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ttlMs,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
}
