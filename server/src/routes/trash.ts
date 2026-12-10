import { Router } from 'express';
import type { FileStorage } from '../storage';
import { readActor } from './helpers';

export function createTrashRouter(storage: FileStorage): Router {
  const router = Router();

  router.get('/', async (_req, res, next) => {
    try {
      const items = await storage.listTrash();
      res.json({ items, total: items.length });
    } catch (err) {
      next(err);
    }
  });

  router.post('/:id/restore', async (req, res, next) => {
    try {
      const { actorName, actorRole } = readActor(req);
      const result = await storage.restoreTrashItem(String(req.params.id), actorName, actorRole);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      const { actorName, actorRole } = readActor(req);
      const result = await storage.permanentlyDeleteTrashItem(
        String(req.params.id),
        actorName,
        actorRole,
      );
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
