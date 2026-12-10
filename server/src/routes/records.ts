import { Router } from 'express';
import type { CollectionName, FileStorage } from '../storage';
import { readActor } from './helpers';

export function createCollectionRouter(storage: FileStorage, collection: CollectionName): Router {
  const router = Router();

  router.get('/', async (_req, res, next) => {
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

  router.post('/', async (req, res, next) => {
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

  router.put('/:id', async (req, res, next) => {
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

  router.delete('/:id', async (req, res, next) => {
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

  return router;
}
