import fs from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { FileStorage } from '../storage';
import { createAuthenticatedTestApp, createTestGuideFixture, loginAs } from './testHelpers';

const tempDirs: string[] = [];

afterEach(async () => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    await fs.rm(dir, { recursive: true, force: true });
  }
});

describe('API & Storage integration', () => {
  it('initializes empty folders and empty index.json on first run without seeding sample data', async () => {
    const { app, dataDir } = await createAuthenticatedTestApp(tempDirs);
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.ok).toBe(true);
    expect(health.body.counts).toEqual({
      guides: 0,
      contacts: 0,
      agencies: 0,
      documents: 0,
      sources: 0,
    });

    const indexRaw = await fs.readFile(path.join(dataDir, 'index.json'), 'utf8');
    expect(JSON.parse(indexRaw)).toEqual([]);

    for (const dir of [
      'guides',
      'contacts',
      'agencies',
      'documents',
      'sources',
      'media',
      '_trash',
    ]) {
      const entries = await fs.readdir(path.join(dataDir, dir));
      expect(entries).toEqual([]);
    }

    // Re-initializing an already-empty workspace must never inject sample records
    const freshStorage = new FileStorage(dataDir);
    await Promise.all([freshStorage.ensureInitialized(), freshStorage.ensureInitialized()]);
    expect(await freshStorage.listGuides()).toEqual([]);
    expect(await freshStorage.getIndex()).toEqual([]);
  });

  it('preserves every activity entry during concurrent recordActivity calls', async () => {
    const { dataDir, storage } = await createAuthenticatedTestApp(tempDirs);
    await storage.ensureInitialized();
    await Promise.all(
      Array.from({ length: 8 }, (_, idx) =>
        storage.recordActivity({
          action: 'created',
          entity_type: 'contact',
          entity_id: `ct_concurrent_${idx}`,
          title: `Contact ${idx}`,
          detail: `contacts/ct_${idx}.json`,
          uploaded_by: 'Concurrency Tester',
          role: 'admin',
        }),
      ),
    );
    const freshStorage = new FileStorage(dataDir);
    expect(await freshStorage.listActivity()).toHaveLength(8);
  });

  it('prevents deleting shared items in use and rejects self-approval / locked slug changes', async () => {
    const { app } = await createAuthenticatedTestApp(tempDirs);
    const adminAgent = await loginAs(app, 'admin_test', 'fixture-pass-admin');
    const authorRevAgent = await loginAs(app, 'author_rev', 'fixture-pass-rev');
    await createTestGuideFixture(authorRevAgent, 'Test Author');

    const contactsRes = await adminAgent.get('/api/contacts');
    const firstContact = contactsRes.body.items[0];
    expect(firstContact.used_in_count).toBeGreaterThan(0);

    const delRes = await adminAgent.delete(`/api/contacts/${firstContact.id}`);
    expect(delRes.status).toBe(409);
    expect(delRes.body.error).toBe('ITEM_IN_USE');

    // Attempt self-approval as Test Author (reviewer) -> 403
    const approveSelf = await authorRevAgent.post('/api/guides/replace-lost-national-id/approve');
    expect(approveSelf.status).toBe(403);

    // Super Admin can approve even their own guide -> 200
    const authorSuperAgent = await loginAs(app, 'author_super', 'fixture-pass-super');
    const approveSuper = await authorSuperAgent.post('/api/guides/replace-lost-national-id/approve');
    expect(approveSuper.status).toBe(200);
    expect(approveSuper.body.guide.lifecycle.status).toBe('approved');

    // Approve as different reviewer -> 200
    const reviewerBAgent = await loginAs(app, 'reviewer_b', 'fixture-pass-revb');
    const approveOther = await reviewerBAgent.post('/api/guides/replace-lost-national-id/approve');
    expect(approveOther.status).toBe(200);
    expect(approveOther.body.guide.lifecycle.status).toBe('approved');

    // Publish and lock the slug without writing a history snapshot.
    const publisherAgent = await loginAs(app, 'publisher_c', 'fixture-pass-pub');
    const publishRes = await publisherAgent.post('/api/guides/replace-lost-national-id/publish');
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.guide.lifecycle.status).toBe('published');
    expect(publishRes.body.guide.lifecycle).not.toHaveProperty('version');
    expect(publishRes.body).not.toHaveProperty('versions');
    await publisherAgent.get('/api/guides/replace-lost-national-id/versions/1').expect(404);
    await publisherAgent.post('/api/guides/replace-lost-national-id/restore/1').expect(404);

    // Try mutating slug of published guide -> 400 SLUG_LOCKED
    const badRename = await publisherAgent.put('/api/guides/replace-lost-national-id').send({
      guide: { ...publishRes.body.guide, slug: 'different-slug' },
      expected_revision: publishRes.body.revision,
    });
    expect(badRename.status).toBe(400);
    expect(badRename.body.error).toBe('SLUG_LOCKED');

    // Stale revision triggers 409 conflict
    const conflict = await publisherAgent.put('/api/guides/replace-lost-national-id').send({
      guide: publishRes.body.guide,
      expected_revision: 'stale-rev',
    });
    expect(conflict.status).toBe(409);
    expect(conflict.body.error).toBe('EDIT_CONFLICT');
  });

  it('saves guide changes and submits for review in the same update', async () => {
    const { app, dataDir } = await createAuthenticatedTestApp(tempDirs);
    const author = await loginAs(app, 'author_rev', 'fixture-pass-rev');
    await createTestGuideFixture(author, 'Test Author');
    const url = '/api/guides/replace-lost-national-id';
    const beforeReview = await author.get('/api/guides?view=review').expect(200);
    expect(beforeReview.body.guides).toEqual([]);
    const { body: draft } = await author.get(url).expect(200);
    const { guide } = draft;
    guide.slug = 'updated-national-id';
    guide.locales['en-LK'].summary = 'Submit this edit with the guide.';
    guide.lifecycle.status = 'in_review';
    guide.steps[0].applies_when = 'Only when your ID was lost.';

    await author
      .put(url)
      .send({ guide, expected_revision: 'stale' })
      .expect(409);
    const response = await author
      .put(url)
      .send({ guide, expected_revision: draft.revision })
      .expect(200);
    expect(response.body.guide.lifecycle.status).toBe('in_review');
    expect(response.body.guide.lifecycle.submitted_by).toBe(
      guide.lifecycle.created_by,
    );
    const { body: review } = await author
      .get('/api/guides?view=review')
      .expect(200);
    expect(
      review.guides.map((item: { guide: unknown }) => item.guide),
    ).toContainEqual(response.body.guide);
    expect(response.body.guide.locales['en-LK'].summary).toBe(
      'Submit this edit with the guide.',
    );
    expect(response.body.guide.steps[0].applies_when).toBe(
      'Only when your ID was lost.',
    );
    await expect(
      fs.access(path.join(dataDir, '_versions')),
    ).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('supports search across Unicode locales, reports generation, and safe PNG media upload', async () => {
    const { app } = await createAuthenticatedTestApp(tempDirs);
    const mediaAgent = await loginAs(app, 'officer_media', 'fixture-pass-med');
    await createTestGuideFixture(mediaAgent, 'Officer Media');

    const searchSi = await mediaAgent.get(`/api/search?q=${encodeURIComponent('හැඳුනුම්පත')}`);
    expect(searchSi.status).toBe(200);
    expect(searchSi.body.results.guides.length).toBe(1);

    const reportsRes = await mediaAgent.get('/api/reports');
    expect(reportsRes.status).toBe(200);
    const uploadedBefore = reportsRes.body.uploads_activity.filter(
      (entry: { action: string }) => entry.action === 'uploaded',
    );
    expect(uploadedBefore).toEqual([]);

    // Reject spoofed non-image PNG upload
    const badUpload = await mediaAgent
      .post('/api/media')
      .attach('file', Buffer.from('not-a-real-png'), {
        filename: 'evil.png',
        contentType: 'image/png',
      });
    expect(badUpload.status).toBe(400);
    expect(badUpload.body.error).toBe('INVALID_IMAGE_CONTENT');

    // Accept valid 1x1 PNG upload and verify upload activity report entry
    const validPng = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360000000020001e221bc330000000049454e44ae426082',
      'hex',
    );
    const okUpload = await mediaAgent
      .post('/api/media')
      .attach('file', validPng, {
        filename: 'Sample Photo!!.png',
        contentType: 'image/png',
      });
    expect(okUpload.status).toBe(201);
    expect(okUpload.body.asset).toMatch(/^media\/sample-photo-.*\.png$/);

    const reportsAfter = await mediaAgent.get('/api/reports');
    expect(reportsAfter.status).toBe(200);
    const uploadedAfter = reportsAfter.body.uploads_activity.filter(
      (entry: { action: string }) => entry.action === 'uploaded',
    );
    expect(uploadedAfter).toHaveLength(1);
    expect(uploadedAfter[0]).toMatchObject({
      action: 'uploaded',
      entity_type: 'media',
      title: 'Sample Photo!!.png',
      uploaded_by: 'Officer Media',
      role: 'publisher',
    });
  });

  it('permanently deletes items when ?permanent=true, unlinks guide references, and logs deleted activity', async () => {
    const { app, dataDir } = await createAuthenticatedTestApp(tempDirs);
    const cleanAgent = await loginAs(app, 'officer_clean', 'fixture-pass-cln');
    await createTestGuideFixture(cleanAgent, 'Officer Clean');

    const docsRes = await cleanAgent.get('/api/documents');
    const firstDoc = docsRes.body.items[0];
    expect(firstDoc.used_in_count).toBeGreaterThan(0);

    // Default DELETE still blocks referenced items with 409
    const blockedDel = await cleanAgent.delete(`/api/documents/${firstDoc.id}`);
    expect(blockedDel.status).toBe(409);

    // Permanent DELETE removes JSON permanently and unlinks guide references
    const permDocDel = await cleanAgent.delete(`/api/documents/${firstDoc.id}?permanent=true`);
    expect(permDocDel.status).toBe(200);
    expect(permDocDel.body.permanently_deleted).toBe(`documents/${firstDoc.id}.json`);

    await expect(
      fs.access(path.join(dataDir, 'documents', `${firstDoc.id}.json`)),
    ).rejects.toThrow();

    const trashDocsDir = path.join(dataDir, '_trash', 'documents');
    const trashDocEntries = await fs.readdir(trashDocsDir).catch(() => []);
    expect(trashDocEntries).toEqual([]);

    const guideAfterDocDel = await cleanAgent.get('/api/guides/replace-lost-national-id');
    expect(guideAfterDocDel.status).toBe(200);
    expect(
      guideAfterDocDel.body.guide.documents.some(
        (d: { document_id: string }) => d.document_id === firstDoc.id,
      ),
    ).toBe(false);

    // Permanent guide delete removes guide JSON, _versions dir, and index entry
    const permGuideDel = await cleanAgent.delete(
      '/api/guides/replace-lost-national-id?permanent=true',
    );
    expect(permGuideDel.status).toBe(200);
    expect(permGuideDel.body.permanently_deleted).toBe('replace-lost-national-id');

    await expect(
      fs.access(path.join(dataDir, 'guides', 'replace-lost-national-id.json')),
    ).rejects.toThrow();
    await expect(
      fs.access(path.join(dataDir, '_versions', guideAfterDocDel.body.guide.id)),
    ).rejects.toThrow();

    const guidesAfter = await cleanAgent.get('/api/guides');
    expect(guidesAfter.body.items).toEqual([]);

    const reportsRes = await cleanAgent.get('/api/reports');
    const deletedEntries = reportsRes.body.uploads_activity.filter(
      (entry: { action: string }) => entry.action === 'deleted',
    );
    expect(deletedEntries).toHaveLength(2);
  });
});
