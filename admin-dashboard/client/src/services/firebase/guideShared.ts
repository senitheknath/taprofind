import { doc, type DocumentData, type Transaction } from "firebase/firestore";
import { GuideSchema, type Guide, type LocaleCode } from "@shared/index";
import { LOCALES } from "@publication";
import { ApiError, type GuideResponse } from "../api";
import { db } from "../firebase";

export type StoredGuide = {
  guide: Guide;
  raw: DocumentData;
  revision: string;
  version: number;
};

export const guideRef = (slug: string) => doc(db, "guides", slug);
export const bootstrapRef = () => doc(db, "publicConfig", "bootstrap");
export const publicId = (id: string, locale: string) => id + "_" + locale;
export const catalogRef = (id: string) => doc(db, "publicCatalog", id);
export const detailRef = (id: string) => doc(db, "publicGuideDetails", id);
export const publicMediaRef = (filename: string) => doc(db, "publicMedia", filename);
export const locales = Object.keys(LOCALES);

export function parseStoredGuide(raw: DocumentData | undefined): StoredGuide | null {
  if (!raw) return null;
  return {
    guide: GuideSchema.parse(raw),
    raw,
    revision: typeof raw._revision === "string" ? raw._revision : "initial",
    version: Number.isSafeInteger(raw.lifecycle?.version)
      ? Math.max(raw.lifecycle.version, 1)
      : 1,
  };
}

export function asGuideResponse(
  { guide, revision }: Pick<StoredGuide, "guide" | "revision">,
  unpublishedLocales?: LocaleCode[],
): GuideResponse {
  return {
    guide,
    revision,
    has_published:
      Boolean(guide.lifecycle.first_published_at) ||
      guide.lifecycle.status === "published",
    ...(unpublishedLocales && unpublishedLocales.length > 0
      ? { unpublished_locales: unpublishedLocales }
      : {}),
  };
}

export function guideNotFound() {
  return new ApiError(404, "NOT_FOUND", "Guide not found.");
}

export function writeGuide(
  tx: Transaction,
  guide: Guide,
  revision: string,
  version: number,
) {
  const snapshot: DocumentData = {
    ...guide,
    lifecycle: { ...guide.lifecycle, version },
    _revision: revision,
  };
  tx.set(guideRef(guide.slug), snapshot);
}
