import express, { type RequestHandler } from 'express';
import { z } from 'zod';
import type { CredentialStore } from './credentials';
import { getAuthUser } from './middleware';
import { LoginRateLimiter } from './rateLimit';
import {
  clearSessionCookie,
  getSessionTokenFromRequest,
  setSessionCookie,
  type SessionStore,
} from './session';

const LoginPayloadSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

const GENERIC_LOGIN_ERROR = 'Incorrect username or password';

interface AuthRouterDeps {
  credentials: CredentialStore;
  sessions: SessionStore;
  rateLimiter: LoginRateLimiter;
  requireAuth: RequestHandler;
  sessionTtlMs?: number;
}

export function createAuthRouter({
  credentials,
  sessions,
  rateLimiter,
  requireAuth,
  sessionTtlMs,
}: AuthRouterDeps) {
  const router = express.Router();

  router.post('/login', async (req, res, next) => {
    try {
      if (!req.is('application/json')) {
        res.status(415).json({
          error: 'UNSUPPORTED_MEDIA_TYPE',
          message: 'Content-Type must be application/json',
        });
        return;
      }

      const parsed = LoginPayloadSchema.safeParse(req.body);
      if (!parsed.success) {
        await rateLimiter.waitFailureDelay();
        res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: GENERIC_LOGIN_ERROR,
        });
        return;
      }

      const { username, password } = parsed.data;
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const limitKey = LoginRateLimiter.buildKey(username, ip);

      const limitStatus = rateLimiter.check(limitKey);
      if (limitStatus.blocked) {
        res.setHeader('Retry-After', String(limitStatus.retryAfterSeconds));
        res.status(429).json({
          error: 'RATE_LIMITED',
          message: `Too many attempts. Try again in ${limitStatus.retryAfterMinutes} ${
            limitStatus.retryAfterMinutes === 1 ? 'minute' : 'minutes'
          }`,
          retry_after_seconds: limitStatus.retryAfterSeconds,
          retry_after_minutes: limitStatus.retryAfterMinutes,
        });
        return;
      }

      const verified = await credentials.verify(username, password);
      if (!verified) {
        rateLimiter.recordFailure(limitKey);
        await rateLimiter.waitFailureDelay();
        res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: GENERIC_LOGIN_ERROR,
        });
        return;
      }

      rateLimiter.reset(limitKey);
      const { token } = sessions.create(verified);
      setSessionCookie(res, token, sessionTtlMs);
      res.json({
        name: verified.name,
        role: verified.role,
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/me', (req, res) => {
    const user = getAuthUser(req);
    if (!user) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
      return;
    }
    res.json({
      name: user.name,
      role: user.role,
    });
  });

  router.post('/logout', requireAuth, (req, res) => {
    const token = getSessionTokenFromRequest(req);
    if (token) {
      sessions.destroy(token);
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  return router;
}
