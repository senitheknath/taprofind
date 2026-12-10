import { useEffect, useState } from 'react';
import { contentSynchronizer } from '@/cache/contentSync';
import { PUBLIC_CACHE_SCOPE } from '@/cache/persistentCache';
import { isTransient, queryClient } from '@/cache/queryClient';
import { recordOperation } from '@/diagnostics/operations';
import { useAuth } from '@/services/auth/AuthProvider';
import { firebaseClients } from '@/services/firebase';
import { doc, onSnapshot } from '@/services/firebase/firestore';

export function useContentSync() {
  const { user, setupError, loading } = useAuth();
  // Attach the live foreground signal listener only for authenticated sessions so casual
  // anonymous/guest visits stay within Spark free-tier read quotas via TTL + manual refresh.
  const activeUid = user?.uid;
  const [error, setError] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!activeUid || setupError || loading) return;
    let alive = true;
    let unsubscribe: (() => void) | undefined;
    let connection = 0;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = contentSynchronizer(PUBLIC_CACHE_SCOPE, queryClient, () => alive);
    const disconnect = () => {
      connection++;
      clearTimeout(timer);
      timer = undefined;
      unsubscribe?.();
      unsubscribe = undefined;
    };
    const connect = () => {
      if (unsubscribe || timer || !alive) return;
      const current = ++connection;
      const fail = (problem: unknown) => {
        if (!alive || current !== connection) return;
        disconnect();
        setError(problem);
        if (isTransient(problem)) {
          timer = setTimeout(() => { timer = undefined; connect(); }, Math.min(1000 * 2 ** Math.min(failures++, 5), 30_000));
        }
      };
      try {
        const { db } = firebaseClients();
        // One small signal document, never an unbounded collection listener.
        unsubscribe = onSnapshot(
          doc(db, 'publicConfig', 'bootstrap'),
          { includeMetadataChanges: true },
          (snapshot) => {
            if (!alive || connection !== current || snapshot.metadata.fromCache) return;
            if (!snapshot.exists()) { fail(new Error('Guide configuration is unavailable.')); return; }
            failures = 0;
            recordOperation('contentSignal', { serverRequests: 1, documentsRead: 1 });
            void sync(snapshot.data()).then(() => {
              if (alive && current === connection) setError(null);
            }, fail);
          },
          fail,
        );
      } catch (problem) { fail(problem); }
    };
    if (typeof document === 'undefined' || document.visibilityState === 'visible') connect();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') connect();
      else disconnect();
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility);
    }
    return () => {
      alive = false;
      disconnect();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility);
      }
    };
  }, [activeUid, setupError, loading, attempt]);
  return {
    error,
    retry: () => {
      setError(null);
      setAttempt((value) => value + 1);
    },
  };
}
