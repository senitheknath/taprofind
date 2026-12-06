import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function findAdminDashboardRoot(startDir: string): string {
  let current = path.resolve(startDir);
  for (let i = 0; i < 8; i++) {
    const pkgPath = path.join(current, 'package.json');
    if (fs.existsSync(pkgPath)) {
      try {
        const raw = fs.readFileSync(pkgPath, 'utf8');
        const pkg = JSON.parse(raw) as { name?: string };
        if (pkg.name === 'taprofind-admin-dashboard') {
          return current;
        }
      } catch {
        // continue walking up
      }
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return path.resolve(startDir, '..', '..');
}

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const ADMIN_DASHBOARD_ROOT = findAdminDashboardRoot(THIS_DIR);

export function resolveDataRoot(customRoot?: string): string {
  if (customRoot) {
    return path.resolve(customRoot);
  }
  if (process.env.TAPROFIND_DATA_DIR) {
    return path.resolve(process.env.TAPROFIND_DATA_DIR);
  }
  return path.resolve(ADMIN_DASHBOARD_ROOT, '..', 'data');
}

export interface DataPaths {
  root: string;
  guides: string;
  contacts: string;
  agencies: string;
  documents: string;
  sources: string;
  media: string;
  trash: string;
  indexFile: string;
  activityFile: string;
}

export function buildDataPaths(dataRoot: string): DataPaths {
  const root = path.resolve(dataRoot);
  return {
    root,
    guides: path.join(root, 'guides'),
    contacts: path.join(root, 'contacts'),
    agencies: path.join(root, 'agencies'),
    documents: path.join(root, 'documents'),
    sources: path.join(root, 'sources'),
    media: path.join(root, 'media'),
    trash: path.join(root, '_trash'),
    indexFile: path.join(root, 'index.json'),
    activityFile: path.join(root, '_activity.json'),
  };
}
