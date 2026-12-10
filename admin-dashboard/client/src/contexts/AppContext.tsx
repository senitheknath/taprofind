import React, { useCallback, useEffect, useState } from "react";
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
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => {
      const next = [...prev, { ...toast, id }];
      // Max 3 visible toasts, newest at the bottom
      return next.length > 3 ? next.slice(-3) : next;
    });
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
