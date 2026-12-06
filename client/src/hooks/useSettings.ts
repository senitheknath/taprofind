import { useApp, type ThemeMode } from "@/contexts/appContextStore";

export function useSettings() {
  const { actor, theme, setTheme, t } = useApp();

  const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
    { value: "light", label: t("settings.themeLight") },
    { value: "dark", label: t("settings.themeDark") },
  ];

  return { actor, theme, setTheme, t, THEME_OPTIONS };
}
