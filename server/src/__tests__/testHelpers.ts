import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { Express } from 'express';
import request from 'supertest';
import { createGuideFromTemplate } from '../../../shared/src/index';
import { createApp, type CreateAppOptions } from '../app';

export interface TestFixtureAccount {
  id: string;
  password: string;
  name?: string;
  role?: 'author' | 'admin' | 'super_admin';
}

const DEFAULT_TEST_ACCOUNTS: TestFixtureAccount[] = [
  { id: 'admin_test', password: 'fixture-pass-admin', name: 'Test Admin', role: 'super_admin' },
  { id: 'author_rev', password: 'fixture-pass-rev', name: 'Test Author', role: 'admin' },
  {
    id: 'author_super',
    password: 'fixture-pass-super',
    name: 'Test Author',
    role: 'super_admin',
  },
  { id: 'reviewer_b', password: 'fixture-pass-revb', name: 'Admin B', role: 'admin' },
  { id: 'publisher_c', password: 'fixture-pass-pub', name: 'Admin C', role: 'admin' },
  { id: 'officer_media', password: 'fixture-pass-med', name: 'Officer Media', role: 'admin' },
  { id: 'officer_clean', password: 'fixture-pass-cln', name: 'Officer Clean', role: 'super_admin' },
  { id: 'author_only', password: 'fixture-pass-auth', name: 'Junior Author', role: 'author' },
];

export async function writeTestLoginFile(
  dataDir: string,
  accounts: TestFixtureAccount[] = DEFAULT_TEST_ACCOUNTS,
): Promise<string> {
  const loginPath = path.join(dataDir, 'login.json');
  await fs.writeFile(
    loginPath,
    JSON.stringify(
      {
        version: '1.0',
        updated_at: '2026-12-02T00:00:00Z',
        accounts,
      },
      null,
      2,
    ),
    'utf8',
  );
  return loginPath;
}

export async function createAuthenticatedTestApp(
  tempDirs: string[],
  options: Omit<CreateAppOptions, 'dataRoot'> = {},
  accounts: TestFixtureAccount[] = DEFAULT_TEST_ACCOUNTS,
) {
  const dataDir = await fs.mkdtemp(path.join(os.tmpdir(), 'taprofind-api-'));
  tempDirs.push(dataDir);
  await writeTestLoginFile(dataDir, accounts);
  const created = createApp({
    dataRoot: dataDir,
    failureDelayMs: 0,
    ...options,
  });
  await created.credentials.ensureInitialized();
  return { dataDir, ...created };
}

export async function loginAs(
  app: Express,
  username: string,
  password: string,
): Promise<ReturnType<typeof request.agent>> {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send({ username, password });
  if (res.status !== 200) {
    throw new Error(`Test login failed for ${username} with status ${res.status}`);
  }
  return agent;
}

export async function createTestGuideFixture(
  agent: ReturnType<typeof request.agent>,
  actorName = 'Test Officer',
  slug = 'replace-lost-national-id',
) {
  const agencyRes = await agent.post('/api/agencies').send({
    name: {
      en: 'Department for Registration of Persons',
      si: 'පුද්ගලයන් ලියාපදිංචි කිරීමේ දෙපාර්තමේන්තුව',
      ta: 'ஆட்பதிவுத் திணைக்களம்',
    },
    website: 'https://drp.example.org',
    hotline: '+94 11 000 0101',
    email: 'info@drp.example.org',
    status: 'active',
  });
  if (agencyRes.status !== 201) {
    throw new Error(`Fixture agency creation failed: ${agencyRes.status}`);
  }
  const agencyId = agencyRes.body.item.id as string;

  const contactRes = await agent.post('/api/contacts').send({
    type: 'hotline',
    agency_id: agencyId,
    label: {
      en: 'NIC Citizen Helpline',
      si: 'හැඳුනුම්පත් උපකාරක සේවාව',
      ta: 'தேசிய அடையாள அட்டை உதவி எண்',
    },
    value: '+94 11 000 0101',
    hours: 'Mon-Fri 08:30-16:15',
    address: { en: '', si: '', ta: '' },
    geo: null,
    status: 'active',
    last_verified: '2026-01-01',
  });
  if (contactRes.status !== 201) {
    throw new Error(`Fixture contact creation failed: ${contactRes.status}`);
  }
  const contactId = contactRes.body.item.id as string;

  const docRes = await agent.post('/api/documents').send({
    name: {
      en: 'Certified Police Complaint Extract',
      si: 'සහතික කළ පොලිස් පැමිණිලි උපුටනය',
      ta: 'சான்றளிக்கப்பட்ட காவல் முறைப்பாட்டுச் சான்று',
    },
    description: {
      en: 'Official complaint extract issued after reporting a lost card.',
      si: 'නැතිවූ කාඩ්පත පිළිබඳ පොලිස් පැමිණිල්ලේ පිටපත.',
      ta: 'தொலைந்த அட்டை குறித்த முறைப்பாட்டுச் சான்று.',
    },
    where_to_get: {
      en: 'Nearest Police Station',
      si: 'ළඟම පොලිස් ස්ථානය',
      ta: 'அருகிலுள்ள காவல் நிலையம்',
    },
    get_it_guide_id: null,
    status: 'active',
  });
  if (docRes.status !== 201) {
    throw new Error(`Fixture document creation failed: ${docRes.status}`);
  }
  const documentId = docRes.body.item.id as string;

  const sourceRes = await agent.post('/api/sources').send({
    type: 'official_portal',
    title: 'NIC Replacement Information Circular',
    url: 'https://drp.example.org/guides/replace-lost-nic',
    retrieved_at: '2026-01-01',
    status: 'active',
  });
  if (sourceRes.status !== 201) {
    throw new Error(`Fixture source creation failed: ${sourceRes.status}`);
  }
  const sourceId = sourceRes.body.item.id as string;

  const base = createGuideFromTemplate('replace', actorName);
  const guide = {
    ...base,
    slug,
    category: 'identity' as const,
    service_name: 'National Identity Card',
    agency_ids: [agencyId],
    documents: [{ document_id: documentId, requirement: 'required' as const, note_key: null }],
    sources: [sourceId],
    contact_ids: [contactId],
    locales: {
      ...base.locales,
      'en-LK': {
        ...base.locales['en-LK'],
        title: 'Replace a lost National Identity Card',
        summary: 'Follow these steps to replace a lost National Identity Card.',
      },
      'si-LK': {
        ...base.locales['si-LK'],
        title: 'නැතිවූ ජාතික හැඳුනුම්පත අලුතින් ලබා ගැනීම',
      },
    },
  };

  const guideRes = await agent.post('/api/guides').send({ guide });
  if (guideRes.status !== 201) {
    throw new Error(`Fixture guide creation failed: ${guideRes.status}`);
  }

  return { agencyId, contactId, documentId, sourceId, guide: guideRes.body.guide };
}
