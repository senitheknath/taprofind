import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { PathTraversalError, resolveInsideRoot } from './atomicFs';
import { CredentialStore } from './auth/credentials';
import { createAuthMiddleware } from './auth/middleware';
import { LoginRateLimiter } from './auth/rateLimit';
import { createAuthRouter } from './auth/routes';
import { SessionStore } from './auth/session';
import { resolveDataRoot } from './paths';
import { createGuidesRouter } from './routes/guides';
import { formatZodIssues } from './routes/helpers';
import { createMediaRouter } from './routes/media';
import { createCollectionRouter } from './routes/records';
import { createTrashRouter } from './routes/trash';
import { FileStorage, HttpError } from './storage';

export interface CreateAppOptions {
  dataRoot?: string;
  sessionTtlMs?: number;
  failureDelayMs?: number;
  maxLoginAttempts?: number;
  rateLimitWindowMs?: number;
  persistSessions?: boolean;
}

export function createApp(options: CreateAppOptions = {}) {
  const dataRoot = resolveDataRoot(options.dataRoot);
  const storage = new FileStorage(dataRoot);
  const credentials = new CredentialStore(dataRoot);
  const sessionFilePath =
    options.persistSessions === false ? undefined : resolveInsideRoot(dataRoot, '_sessions.json');
  const sessions = new SessionStore(options.sessionTtlMs, sessionFilePath);
  const rateLimiter = new LoginRateLimiter({
    failureDelayMs: options.failureDelayMs,
    maxAttempts: options.maxLoginAttempts,
    windowMs: options.rateLimitWindowMs,
  });
  const { attachSession, requireAuth } = createAuthMiddleware(sessions);
  const app = express();

  const allowedOrigins = new Set(
    (process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        callback(null, !origin || allowedOrigins.has(origin));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '5mb' }));
  app.use(attachSession);

  // Block traversal or direct probing of private auth/session files
  app.use((req, res, next) => {
    const rawUrl = req.originalUrl || req.url;
    let decodedUrl = rawUrl;
    try {
      decodedUrl = decodeURIComponent(rawUrl);
    } catch {
      // keep rawUrl if malformed percent-encoding
    }
    const lowerUrl = decodedUrl.toLowerCase();
    if (lowerUrl.includes('login.json') || lowerUrl.includes('_sessions.json')) {
      res.status(403).json({ error: 'FORBIDDEN', message: 'Access denied' });
      return;
    }
    if (rawUrl.startsWith('/media') && decodedUrl.includes('..')) {
      res.status(403).json({ error: 'FORBIDDEN', message: 'Access denied' });
      return;
    }
    next();
  });

  // Serve uploaded images safely (authenticated only)
  app.use(
    '/media',
    requireAuth,
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(storage.paths.media, { dotfiles: 'deny' }),
  );

  app.get('/api/health', async (_req, res, next) => {
    try {
      await storage.ensureInitialized();
      const [index, contacts, agencies, documents, sources] = await Promise.all([
        storage.getIndex(),
        storage.listCollection('contacts'),
        storage.listCollection('agencies'),
        storage.listCollection('documents'),
        storage.listCollection('sources'),
      ]);
      res.json({
        ok: true,
        dataRoot: storage.paths.root,
        counts: {
          guides: index.length,
          contacts: contacts.length,
          agencies: agencies.length,
          documents: documents.length,
          sources: sources.length,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Auth routes (/api/auth/login and /api/auth/me are public; /api/auth/logout requires auth)
  app.use(
    '/api/auth',
    createAuthRouter({
      credentials,
      sessions,
      rateLimiter,
      requireAuth,
      sessionTtlMs: options.sessionTtlMs,
    }),
  );

  // Protect all remaining /api/* routes
  app.use('/api', requireAuth);

  // Domain routers
  app.use('/api/guides', createGuidesRouter(storage));
  app.use('/api/contacts', createCollectionRouter(storage, 'contacts'));
  app.use('/api/agencies', createCollectionRouter(storage, 'agencies'));
  app.use('/api/documents', createCollectionRouter(storage, 'documents'));
  app.use('/api/sources', createCollectionRouter(storage, 'sources'));
  app.use('/api/media', createMediaRouter(storage));
  app.use('/api/trash', createTrashRouter(storage));

  // Global fuzzy search
  app.get('/api/search', async (req, res, next) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const results = await storage.searchAll(q);
      res.json({ query: q, results });
    } catch (err) {
      next(err);
    }
  });

  // Reports
  app.get('/api/reports', async (_req, res, next) => {
    try {
      const report = await storage.generateReports();
      res.json(report);
    } catch (err) {
      next(err);
    }
  });

  // Central error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      res.status(400).json({
        error: 'VALIDATION_ERROR',
        message: 'Validation failed. Please check the highlighted fields.',
        fieldErrors: formatZodIssues(err),
      });
      return;
    }

    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      const message =
        err.code === 'LIMIT_FILE_SIZE' ? 'Image exceeds the 5 MB upload limit.' : err.message;
      res.status(status).json({
        error: err.code,
        message,
      });
      return;
    }

    if (err instanceof PathTraversalError) {
      res.status(400).json({
        error: 'PATH_TRAVERSAL',
        message: err.message,
      });
      return;
    }

    if (err instanceof HttpError) {
      res.status(err.status).json({
        error: err.code,
        message: err.message,
        details: err.details,
      });
      return;
    }

    console.error('[Server Error]', err);
    res.status(500).json({
      error: 'INTERNAL_ERROR',
      message: 'Unexpected server error',
    });
  });

  return { app, storage, credentials, sessions };
}
