import { collection, getDocsFromServer, limit, query, where } from '@/services/firebase/firestore';
import { z } from 'zod';
import { cachedRead } from '@/cache/persistentCache';
import { recordOperation } from '@/diagnostics/operations';
import { agencySchema, type AgencyEntry } from '@/domain/public';
import { firebaseClients } from '@/services/firebase';

const MAX_AGENCIES = 100;
const agenciesListSchema = z.array(agencySchema).max(MAX_AGENCIES);

export function getActiveAgencies(scope: string, force = false) {
  return cachedRead(
    scope,
    'agencies:active',
    60 * 60_000,
    agenciesListSchema,
    async () => {
      recordOperation('agencies', { serverRequests: 1 });
      const result = await getDocsFromServer(
        query(
          collection(firebaseClients().db, 'agencies'),
          where('status', '==', 'active'),
          limit(MAX_AGENCIES),
        ),
      );
      recordOperation('agencies', { documentsRead: Math.max(1, result.size) });
      const items: AgencyEntry[] = [];
      for (const snapshot of result.docs) {
        const parsed = agencySchema.safeParse({
          ...snapshot.data(),
          id: snapshot.id,
        });
        if (parsed.success) {
          items.push(parsed.data);
        }
      }
      return items;
    },
    force,
  );
}
