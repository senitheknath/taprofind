import path from 'node:path';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { type UserRole } from '../../shared/src/index';
import { PathTraversalError, resolveInsideRoot, writeBufferAtomic } from './atomicFs';
import { CredentialStore } from './auth/credentials';
import { createAuthMiddleware, getAuthUser } from './auth/middleware';
import { LoginRateLimiter } from './auth/rateLimit';
import { createAuthRouter } from './auth/routes';
import { SessionStore } from './auth/session';
import { resolveDataRoot } from './paths';
import { FileStorage, HttpError, type CollectionName } from './storage';

const ALLOWED_IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

function verifyImageMagicBytes(buf: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  // WEBP: RIFF .... WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function sanitizeImageFilename(originalName: string, detectedType: 'png' | 'jpg' | 'webp'): string {
  const parsed = path.parse(originalName);
  const safeBase = parsed.name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  const ext = detectedType === 'jpg' ? '.jpg' : `.${detectedType}`;
  return `${safeBase || 'image'}-${stamp}-${rand}${ext}`;
}

function readActor(req: Request): { actorName: string; actorRole: UserRole } {
  const user = getAuthUser(req);
  if (!user) {
    throw new HttpError(401, 'UNAUTHORIZED', 'Authentication required');
  }
  return {
    actorName: user.name,
    actorRole: user.role,
  };
}

function formatZodIssues(err: ZodError) {
  return err.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
    code: issue.code,
  }));
}

export interface CreateAppOptions {
  dataRoot?: string;
  sessionTtlMs?: number;
  failureDelayMs?: number;
  maxLoginAttempts?: number;
  rateLimitWindowMs?: number;
}

export function createApp(options: CreateAppOptions = {}) {
  const dataRoot = resolveDataRoot(options.dataRoot);
  const storage = new FileStorage(dataRoot);
  const credentials = new CredentialStore(dataRoot);
  const sessions = new SessionStore(options.sessionTtlMs);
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

  // Block any traversal or direct login.json probing early (including /media/../login.json)
  app.use((req, res, next) => {
    const rawUrl = req.originalUrl || req.url;
    let decodedUrl = rawUrl;
    try {
      decodedUrl = decodeURIComponent(rawUrl);
    } catch {
      // keep rawUrl if malformed percent-encoding
    }
    if (decodedUrl.toLowerCase().includes('login.json')) {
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

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!ALLOWED_IMAGE_EXT.has(ext) || !ALLOWED_IMAGE_MIME.has(file.mimetype)) {
        cb(new HttpError(400, 'INVALID_FILE_TYPE', 'Only PNG, JPG, and WebP images are allowed.'));
        return;
      }
      cb(null, true);
    },
  });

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

  // Guides list
  app.get('/api/guides', async (req, res, next) => {
    try {
      const items = await storage.getIndex();
      if (req.query.view === 'review') {
        const isInQueue = (status: string) => status === 'in_review' || status === 'approved';
        const guides = [];
        for (const item of items) {
          if (!isInQueue(item.status)) continue;
          const record = await storage.getGuideBySlug(item.slug);
          if (record && isInQueue(record.guide.lifecycle.status)) {
            guides.push({ guide: record.guide, revision: record.revision });
          }
        }
        res.json({ guides });
        return;
      }
      if (req.query.full === 'true') {
        const full = await storage.listGuides();
        res.json({
          items,
          guides: full.map((f) => ({ guide: f.item, revision: f.revision })),
          total: items.length,
        });
        return;
      }
      res.json({ items, total: items.length });
    } catch (err) {
      next(err);
    }
  });

  // Create guide
  app.post('/api/guides', async (req, res, next) => {
    try {
      const { actorName, actorRole } = readActor(req);
      const body =
        req.body && typeof req.body === 'object' && 'guide' in req.body
          ? (req.body as { guide: unknown }).guide
          : req.body;
      const result = await storage.createGuide(body, actorName, actorRole);
      res.status(201).json({
        guide: result.guide,
        revision: result.revision,
        has_published: result.guide.lifecycle.status === 'published',
      });
    } catch (err) {
      next(err);
    }
  });

  // Publish guide
  app.post('/api/guides/:id/publish', async (req, res, next) => {
    try {
      const { actorName, actorRole } = readActor(req);
      const result = await storage.publishGuide(String(req.params.id), {
        actorName,
        actorRole,
      });
      res.json({
        guide: result.guide,
        revision: result.revision,
        has_published: true,
      });
    } catch (err) {
      next(err);
    }
  });

  // Approve guide (anti-self-approval enforced)
  app.post('/api/guides/:id/approve', async (req, res, next) => {
    try {
      const { actorName, actorRole } = readActor(req);
      const found = await storage.findGuideByIdOrSlug(String(req.params.id));
      if (!found) {
        throw new HttpError(404, 'NOT_FOUND', 'Guide not found');
      }
      const updated = await storage.updateGuide(
        found.guide.slug,
        {
          ...found.guide,
          lifecycle: {
            ...found.guide.lifecycle,
            status: 'approved',
          },
        },
        {
          expectedRevision: found.revision,
          actorName,
          actorRole,
        },
      );
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  // Get single guide by slug
  app.get('/api/guides/:slug', async (req, res, next) => {
    try {
      const result = await storage.getGuideBySlug(String(req.params.slug));
      if (!result) {
        throw new HttpError(404, 'NOT_FOUND', `Guide "${req.params.slug}" not found`);
      }
      res.setHeader('ETag', result.revision);
      res.json({
        guide: result.guide,
        revision: result.revision,
        has_published: result.has_published,
      });
    } catch (err) {
      next(err);
    }
  });

  // Update guide by slug
  app.put('/api/guides/:slug', async (req, res, next) => {
    try {
      const { actorName, actorRole } = readActor(req);
      const bodyObj = req.body as Record<string, unknown>;
      const guidePayload =
        bodyObj && typeof bodyObj === 'object' && 'guide' in bodyObj ? bodyObj.guide : bodyObj;
      const expectedRevision =
        (bodyObj && typeof bodyObj.expected_revision === 'string'
          ? bodyObj.expected_revision
          : undefined) ?? req.header('if-match');
      const force = Boolean(bodyObj && bodyObj.force === true);

      const result = await storage.updateGuide(String(req.params.slug), guidePayload, {
        expectedRevision,
        force,
        actorName,
        actorRole,
      });
      res.setHeader('ETag', result.revision);
      res.json({
        guide: result.guide,
        revision: result.revision,
        has_published: result.has_published,
      });
    } catch (err) {
      next(err);
    }
  });

  // Archive guide (move to _trash) or permanently delete when ?permanent=true
  app.delete('/api/guides/:slug', async (req, res, next) => {
    try {
      const { actorName, actorRole } = readActor(req);
      const permanent = req.query.permanent === 'true';
      const result = await storage.archiveGuide(
        String(req.params.slug),
        actorName,
        actorRole,
        permanent,
      );
      res.json({ ok: true, ...result });
    } catch (err) {
      next(err);
    }
  });

  // Shared entity CRUD factory
  const registerCollectionRoutes = (collection: CollectionName) => {
    app.get(`/api/${collection}`, async (_req, res, next) => {
      try {
        const records = await storage.listCollection(collection);
        const itemsWithUsage = await Promise.all(
          records.map(async (r) => {
            const id = (r.item as { id: string }).id;
            const usage = await storage.getItemUsage(id);
            return {
              ...r.item,
              revision: r.revision,
              used_in_count: usage.length,
              used_in_guides: usage,
            };
          }),
        );
        res.json({ items: itemsWithUsage, total: itemsWithUsage.length });
      } catch (err) {
        next(err);
      }
    });

    app.post(`/api/${collection}`, async (req, res, next) => {
      try {
        const { actorName, actorRole } = readActor(req);
        const payload =
          req.body && typeof req.body === 'object' && 'item' in req.body
            ? (req.body as { item: unknown }).item
            : req.body;
        const created = await storage.createCollectionItem(
          collection,
          payload,
          actorName,
          actorRole,
        );
        res.status(201).json({
          item: created.item,
          revision: created.revision,
          used_in_count: 0,
          used_in_guides: [],
        });
      } catch (err) {
        next(err);
      }
    });

    app.put(`/api/${collection}/:id`, async (req, res, next) => {
      try {
        const { actorName, actorRole } = readActor(req);
        const bodyObj = req.body as Record<string, unknown>;
        const payload =
          bodyObj && typeof bodyObj === 'object' && 'item' in bodyObj ? bodyObj.item : bodyObj;
        const expectedRevision =
          bodyObj && typeof bodyObj.expected_revision === 'string'
            ? bodyObj.expected_revision
            : req.header('if-match');
        const updated = await storage.updateCollectionItem(
          collection,
          String(req.params.id),
          payload,
          expectedRevision,
          actorName,
          actorRole,
        );
        const usage = await storage.getItemUsage(String(req.params.id));
        res.json({
          item: updated.item,
          revision: updated.revision,
          used_in_count: usage.length,
          used_in_guides: usage,
        });
      } catch (err) {
        next(err);
      }
    });

    app.delete(`/api/${collection}/:id`, async (req, res, next) => {
      try {
        const { actorName, actorRole } = readActor(req);
        const permanent = req.query.permanent === 'true';
        const result = await storage.deleteCollectionItem(
          collection,
          String(req.params.id),
          actorName,
          actorRole,
          permanent,
        );
        res.json({ ok: true, ...result });
      } catch (err) {
        next(err);
      }
    });
  };

  registerCollectionRoutes('contacts');
  registerCollectionRoutes('agencies');
  registerCollectionRoutes('documents');
  registerCollectionRoutes('sources');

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

  // Media management
  app.get('/api/media', async (_req, res, next) => {
    try {
      const items = await storage.listMedia();
      res.json({ items, total: items.length });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/media', upload.single('file'), async (req, res, next) => {
    try {
      await storage.ensureInitialized();
      if (!req.file) {
        throw new HttpError(400, 'NO_FILE', 'Upload a PNG, JPG, or WebP file under field "file"');
      }
      const detected = verifyImageMagicBytes(req.file.buffer);
      if (!detected) {
        throw new HttpError(
          400,
          'INVALID_IMAGE_CONTENT',
          'File content does not match a valid PNG, JPEG, or WebP image.',
        );
      }
      const { actorName, actorRole } = readActor(req);
      const filename = sanitizeImageFilename(req.file.originalname, detected);
      const destPath = resolveInsideRoot(storage.paths.media, filename);
      await writeBufferAtomic(destPath, req.file.buffer);
      await storage.recordActivity({
        action: 'uploaded',
        entity_type: 'media',
        entity_id: filename,
        title: req.file.originalname,
        detail: `media/${filename} (${Math.max(1, Math.round(req.file.buffer.length / 1024))} KB)`,
        uploaded_by: actorName,
        role: actorRole,
      });

      res.status(201).json({
        filename,
        asset: `media/${filename}`,
        url: `/media/${filename}`,
        size: req.file.buffer.length,
        mime: req.file.mimetype,
      });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/media/:filename', async (req, res, next) => {
    try {
      const { actorName, actorRole } = readActor(req);
      const permanent = req.query.permanent === 'true';
      const result = await storage.deleteMedia(
        String(req.params.filename),
        actorName,
        actorRole,
        permanent,
      );
      res.json({ ok: true, ...result });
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
