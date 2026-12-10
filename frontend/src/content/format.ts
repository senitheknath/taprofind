/**
 * Replaces `{key}` placeholders in a localized string template without concatenating fragments.
 */
export function formatString(
  template: string,
  values: Record<string, string | number>,
): string {
  const entries = new Map<string, string | number>(Object.entries(values));
  return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (_match, key: string) => {
    const replacement = entries.get(key);
    return replacement !== undefined ? String(replacement) : '';
  });
}
