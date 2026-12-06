import React, { useCallback, useEffect, useRef, useState } from "react";
import { type ActorIdentity } from "@/services/api";
import { useAuth } from "@/features/auth/authContextStore";
import {
  translate,
  type TranslationKey,
  type UiLang,
} from "@/i18n/translations";
import {
  AppContext,
  type ThemeMode,
  type ToastItem,
} from "@/contexts/appContextStore";

const THEME_STORAGE_KEY = "taprofind_theme_v1";
const UI_LANG_STORAGE_KEY = "taprofind_ui_lang_v1";

function loadInitialUiLang(): UiLang {
  try {
    const raw = localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (raw === "en" || raw === "si" || raw === "ta") {
      return raw;
    }
  } catch {
    // ignore
  }
  return "en";
}

function loadInitialTheme(): ThemeMode {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "light" || raw === "dark") {
      return raw;
    }
  } catch {
    // ignore
  }
  return "light";
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const actor: ActorIdentity = user ?? { name: "", role: "author" };
  const [theme, setThemeState] = useState<ThemeMode>(loadInitialTheme);
  const [uiLang, setUiLangState] = useState<UiLang>(loadInitialUiLang);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const toastTimersRef = useRef<Map<string, number>>(new Map());

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const setUiLang = useCallback((next: UiLang) => {
    setUiLangState(next);
    try {
      localStorage.setItem(UI_LANG_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(uiLang, key, vars),
    [uiLang],
  );

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    const canvas = getComputedStyle(root)
      .getPropertyValue("--color-bg-canvas")
      .trim();
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", canvas);
  }, [theme]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const timer = toastTimersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => {
      const next = [...prev, { ...toast, id }];
      if (next.length > 4) {
        const evicted = next.slice(0, next.length - 4);
        for (const item of evicted) {
          const oldTimer = toastTimersRef.current.get(item.id);
          if (oldTimer !== undefined) {
            window.clearTimeout(oldTimer);
            toastTimersRef.current.delete(item.id);
          }
        }
        return next.slice(-4);
      }
      return next;
    });
    const duration = toast.actionLabel ? 7000 : 4500;
    const timer = window.setTimeout(() => {
      toastTimersRef.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
    toastTimersRef.current.set(id, timer);
  }, []);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      for (const timer of timers.values()) {
        window.clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  // Global Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <AppContext.Provider
      value={{
        actor,
        theme,
        setTheme,
        uiLang,
        setUiLang,
        t,
        isOnline,
        toasts,
        notify,
        dismissToast,
        searchOpen,
        setSearchOpen,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
