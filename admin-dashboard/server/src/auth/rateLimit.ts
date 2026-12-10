interface RateLimitStatus {
  blocked: boolean;
  retryAfterSeconds: number;
  retryAfterMinutes: number;
}

interface FailureEntry {
  count: number;
  windowStart: number;
}

interface RateLimiterOptions {
  maxAttempts?: number;
  windowMs?: number;
  failureDelayMs?: number;
}

export class LoginRateLimiter {
  private readonly maxAttempts: number;
  private readonly windowMs: number;
  private readonly failureDelayMs: number;
  private readonly failures = new Map<string, FailureEntry>();

  constructor(options: RateLimiterOptions = {}) {
    this.maxAttempts = options.maxAttempts ?? 5;
    this.windowMs = options.windowMs ?? 15 * 60 * 1000;
    this.failureDelayMs = options.failureDelayMs ?? 150;
  }

  static buildKey(username: string, ip: string): string {
    return `${username.trim().toLowerCase()}::${ip.trim() || 'unknown'}`;
  }

  check(key: string): RateLimitStatus {
    const entry = this.failures.get(key);
    if (!entry) {
      return { blocked: false, retryAfterSeconds: 0, retryAfterMinutes: 0 };
    }

    const elapsed = Date.now() - entry.windowStart;
    if (elapsed >= this.windowMs) {
      this.failures.delete(key);
      return { blocked: false, retryAfterSeconds: 0, retryAfterMinutes: 0 };
    }

    if (entry.count >= this.maxAttempts) {
      const remainingMs = Math.max(1000, this.windowMs - elapsed);
      return {
        blocked: true,
        retryAfterSeconds: Math.ceil(remainingMs / 1000),
        retryAfterMinutes: Math.max(1, Math.ceil(remainingMs / 60000)),
      };
    }

    return { blocked: false, retryAfterSeconds: 0, retryAfterMinutes: 0 };
  }

  recordFailure(key: string): void {
    const now = Date.now();
    this.pruneExpired(now);
    const existing = this.failures.get(key);
    if (!existing || now - existing.windowStart >= this.windowMs) {
      this.failures.set(key, { count: 1, windowStart: now });
      return;
    }
    existing.count += 1;
  }

  private pruneExpired(now = Date.now()): void {
    if (this.failures.size < 256) return;
    for (const [k, entry] of this.failures) {
      if (now - entry.windowStart >= this.windowMs) {
        this.failures.delete(k);
      }
    }
  }

  reset(key: string): void {
    this.failures.delete(key);
  }

  async waitFailureDelay(): Promise<void> {
    if (this.failureDelayMs <= 0) return;
    await new Promise((resolve) => setTimeout(resolve, this.failureDelayMs));
  }
}
