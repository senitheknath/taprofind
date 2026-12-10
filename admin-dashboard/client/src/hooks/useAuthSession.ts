import { useCallback, useEffect, useState } from "react";
import { api, setOnUnauthorized, type ActorIdentity } from "@/services/api";
import { type AuthStatus } from "@/features/auth/authContextStore";
import { usesFirebase } from "@/services/backendMode";

export function useAuthSession() {
  const [user, setUser] = useState<ActorIdentity | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .authMe()
      .then((me) => {
        if (!active) return;
        setUser(me);
        setStatus("authenticated");
        setSessionExpired(false);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setStatus("unauthenticated");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!usesFirebase) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void import("@/services/firebase").then(({ subscribeToFirebaseSignOut }) => {
      if (!active) return;
      unsubscribe = subscribeToFirebaseSignOut(() => {
        setUser(null);
        setStatus((current) => current === "authenticated" ? "unauthenticated" : current);
      });
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    setOnUnauthorized(() => {
      setUser(null);
      setStatus((prev) => {
        if (prev === "authenticated") {
          setSessionExpired(true);
        }
        return "unauthenticated";
      });
    });
    return () => setOnUnauthorized(null);
  }, []);

  const login = useCallback(async (username: string, password: string) => {
    const loggedIn = await api.authLogin(username, password);
    setUser(loggedIn);
    setSessionExpired(false);
    setStatus("authenticated");
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.authLogout();
    } catch {
      // Clear local auth state even if session already expired
    }
    setUser(null);
    setSessionExpired(false);
    setStatus("unauthenticated");
  }, []);
  return { user, status, sessionExpired, login, logout };
}
