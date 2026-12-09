import React, { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { configurationError } from '@/config/env';
import { clearAccountCache } from '@/cache/persistentCache';
import { flushRecentSearches } from '@/cache/recentSearches';
import { queryClient } from '@/cache/queryClient';
import { googleLogin } from './google';
import { watchSession, resetContentSession, endSession } from './session';
import type { CitizenUser } from './types';
export type { CitizenUser } from './types';
interface AuthState { user: CitizenUser | null; guest: boolean; loading: boolean; setupError: string | null; login(): Promise<void>; enterGuestMode(): void; logout(): Promise<void> }
const Context = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CitizenUser | null>(null);
  const [guest, setGuest] = useState(false);
  const [loading, setLoading] = useState(() => !configurationError());
  const [setupError, setSetupError] = useState<string | null>(configurationError);
  const previousUid = useRef<string | null>(null);
  const generation = useRef(0);
  useEffect(() => {
    if (configurationError()) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void Promise.resolve().then(() => {
      if (!active) return;
    try {
      unsubscribe = watchSession(async (mapped) => {
        const current = ++generation.current;
        const oldUid = previousUid.current;
        previousUid.current = mapped?.uid ?? null;
        if (oldUid && oldUid !== mapped?.uid) {
          setUser(null); setLoading(true);
          try {
            await queryClient.cancelQueries(); queryClient.clear(); await flushRecentSearches(); await clearAccountCache(oldUid);
            await resetContentSession();
          } catch { if (active && current === generation.current) { setSetupError('Session cleanup failed. Restart the app before signing in again.'); setLoading(false); } return; }
        }
        if (active && current === generation.current) { setUser(mapped); if (mapped) setGuest(false); setLoading(false); }
      });
    } catch (error) { if (active) { setSetupError(__DEV__ && error instanceof Error ? error.message : 'Firebase could not initialize. Check the configuration for this platform.'); setLoading(false); } }
    });
    return () => { active = false; unsubscribe?.(); };
  }, []);
  const logout = async () => {
    const account = user;
    if (!account) return;
    previousUid.current = null;
    generation.current++;
    setGuest(false);
    setUser(null);
    setLoading(true);
    try {
      await queryClient.cancelQueries(); queryClient.clear();
      await flushRecentSearches(); await clearAccountCache(account.uid);
      // Terminate before clearing the native cache so a different account cannot reuse it.
      await resetContentSession();
    } catch (error) {
      setSetupError('Session cleanup failed. Restart the app before signing in again.');
      throw error;
    }
    finally {
      try { await endSession(); } finally { setLoading(false); }
    }
  };
  const enterGuestMode = () => setGuest(true);
  return <Context.Provider value={{ user, guest, loading, setupError, login: googleLogin, enterGuestMode, logout }}>{children}</Context.Provider>;
}
export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error('AuthProvider is required.');
  return value;
}
