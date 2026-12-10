import type { Request } from 'express';
import type { ZodError } from 'zod';
import type { UserRole } from '../../../shared/src/index';
import { getAuthUser } from '../auth/middleware';
import { HttpError } from '../storage';

export function readActor(req: Request): { actorName: string; actorRole: UserRole } {
  const user = getAuthUser(req);
  if (!user) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Authentication required');
  }
  return {
    actorName: user.name,
    actorRole: user.role,
  };
}

export function formatZodIssues(err: ZodError) {
  return err.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
    code: issue.code,
  }));
}
