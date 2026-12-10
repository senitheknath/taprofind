import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { resolveInsideRoot, writeBufferAtomic } from '../atomicFs';
import { type FileStorage, HttpError } from '../storage';
import { readActor } from './helpers';

const ALLOWED_IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

function verifyImageMagicBytes(buf: Buffer): 'png' | 'jpg' | 'webp' | null {
  if (buf.length < 12) return null;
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
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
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

export function createMediaRouter(storage: FileStorage): Router {
  const router = Router();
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

  router.get('/', async (_req, res, next) => {
    try {
      const items = await storage.listMedia();
      res.json({ items, total: items.length });
    } catch (err) {
      next(err);
    }
  });

  router.post('/', upload.single('file'), async (req, res, next) => {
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

  router.delete('/:filename', async (req, res, next) => {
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

  return router;
}
