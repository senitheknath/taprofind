import { collection, getDocsFromServer, limit, query, where } from '@/services/firebase/firestore';
import { z } from 'zod';
import { cachedRead } from '@/cache/persistentCache';
import { recordOperation } from '@/diagnostics/operations';
import { contactSchema, type ContactEntry } from '@/domain/public';
import { firebaseClients } from '@/services/firebase';

const MAX_CONTACTS = 100;
const contactsListSchema = z.array(contactSchema).max(MAX_CONTACTS);

export function getActiveContacts(scope: string, force = false) {
  return cachedRead(
    scope,
    'contacts:active',
    60 * 60_000,
    contactsListSchema,
    async () => {
      recordOperation('contacts', { serverRequests: 1 });
      const result = await getDocsFromServer(
        query(
          collection(firebaseClients().db, 'contacts'),
          where('status', '==', 'active'),
          limit(MAX_CONTACTS),
        ),
      );
      recordOperation('contacts', { documentsRead: Math.max(1, result.size) });
      const items: ContactEntry[] = [];
      for (const snapshot of result.docs) {
        const parsed = contactSchema.safeParse({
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
