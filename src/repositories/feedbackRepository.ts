import { requireConnection } from '@/cache/connectivity';
import { collection, doc, serverTimestamp, setDoc } from '@/services/firebase/firestore';
import { feedbackInputSchema, type FeedbackInput } from '@/domain/public';
import { firebaseClients } from '@/services/firebase';
import { recordOperation } from '@/diagnostics/operations';
export function feedbackReference(uid: string) { return doc(collection(firebaseClients().db, 'citizenProfiles', uid, 'feedback')); }
export async function submitFeedback(uid: string, id: string, input: FeedbackInput) {
  const fields = feedbackInputSchema.parse(input);
  await requireConnection();
  await setDoc(doc(firebaseClients().db, 'citizenProfiles', uid, 'feedback', id), { ...fields, createdAt: serverTimestamp() });
  recordOperation('feedback', { writes: 1 });
}
