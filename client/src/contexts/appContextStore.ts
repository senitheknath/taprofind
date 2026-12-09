import { createContext, useContext } from "react";
import type { ActorIdentity } from "@/services/api";
import type { TranslationKey, UiLang } from "@/i18n/translations";

export type ThemeMode = "light" | "dark";

export type ToastTone = "success" | "warning" | "error" | "info" | "loading";

export interface ToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface AppContextValue {
  actor: ActorIdentity;
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  uiLang: UiLang;
  setUiLang: (lang: UiLang) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  isOnline: boolean;
  toasts: ToastItem[];
  notify: (toast: Omit<ToastItem, "id">) => void;
  dismissToast: (id: string) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
