import type { Contact, LocaleCode } from "@shared/index";

export function shortLang(locale: LocaleCode): "en" | "si" | "ta" {
  return locale === "si-LK" ? "si" : locale === "ta-LK" ? "ta" : "en";
}

export function pickLocalized(
  obj: { en: string; si: string; ta: string } | undefined,
  locale: LocaleCode,
): { text: string; isFallback: boolean } {
  if (!obj) return { text: "", isFallback: false };
  const key = shortLang(locale);
  const direct = obj[key]?.trim();
  if (direct) return { text: direct, isFallback: false };
  return {
    text: obj.en || "",
    isFallback: locale !== "en-LK" && Boolean(obj.en),
  };
}

export function resolveContactMapsHref(
  ct: Contact,
  addressText: string,
): string | null {
  if (ct.maps_url) return ct.maps_url;
  if (ct.geo) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${ct.geo.lat},${ct.geo.lng}`,
    )}`;
  }
  if (addressText) {
    const query = /sri lanka|united kingdom/i.test(addressText)
      ? addressText
      : `${addressText}, Sri Lanka`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }
  return null;
}
