import type { NextFunction, Request, Response } from 'express';
import { getSessionTokenFromRequest, type SessionStore, type SessionUser } from './session';

const AUTH_USER_SYMBOL = Symbol('taprofindAuthUser');

type RequestWithAuth = Request & {
  [AUTH_USER_SYMBOL]?: SessionUser;
};

export function getAuthUser(req: Request): SessionUser | null {
  return (req as RequestWithAuth)[AUTH_USER_SYMBOL] ?? null;
}

export function createAuthMiddleware(sessions: SessionStore) {
  const attachSession = (req: Request, _res: Response, next: NextFunction) => {
    const token = getSessionTokenFromRequest(req);
    if (token) {
      const user = sessions.get(token);
      if (user) {
        (req as RequestWithAuth)[AUTH_USER_SYMBOL] = user;
      }
    }
    next();
  };

  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    const user = getAuthUser(req);
    if (!user) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Authentication required',
      });
      return;
    }
    next();
  };

  return { attachSession, requireAuth };
}
