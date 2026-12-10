import { Router } from 'express';
import { type FileStorage, HttpError } from '../storage';
import { readActor } from './helpers';

export function createGuidesRouter(storage: FileStorage): Router {
  const router = Router();

  router.get('/', async (req, res, next) => {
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

  router.post('/', async (req, res, next) => {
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

  router.post('/:id/publish', async (req, res, next) => {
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

  router.post('/:id/approve', async (req, res, next) => {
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

  router.get('/:slug', async (req, res, next) => {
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

  router.put('/:slug', async (req, res, next) => {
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

  router.delete('/:slug', async (req, res, next) => {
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

  return router;
}
