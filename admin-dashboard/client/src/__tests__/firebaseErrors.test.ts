import { FirebaseError } from "firebase/app";
import { describe, expect, it } from "vitest";
import { ApiError } from "../services/api";
import {
  mapFirebaseError,
  requireAdmin,
  requireSuperAdmin,
} from "../services/firebase";
import {
  pickLocalized,
  resolveContactMapsHref,
} from "../components/citizen/citizenGuideUtils";

describe("Firebase error mapping & role guards", () => {
  it("maps known FirebaseError codes to ApiError with proper status codes", () => {
    const rateLimited = mapFirebaseError(
      new FirebaseError("auth/too-many-requests", "Too many"),
    );
    expect(rateLimited).toBeInstanceOf(ApiError);
    expect((rateLimited as ApiError).status).toBe(429);

    const denied = mapFirebaseError(
      new FirebaseError("permission-denied", "Denied"),
    );
    expect(denied).toBeInstanceOf(ApiError);
    expect((denied as ApiError).status).toBe(403);

    const invalidCreds = mapFirebaseError(
      new FirebaseError("auth/invalid-credential", "Bad creds"),
    );
    expect(invalidCreds).toBeInstanceOf(ApiError);
    expect((invalidCreds as ApiError).status).toBe(401);

    const passthrough = new Error("non-firebase");
    expect(mapFirebaseError(passthrough)).toBe(passthrough);
  });

  it("enforces requireAdmin and requireSuperAdmin", () => {
    expect(() =>
      requireAdmin({ name: "Author", role: "author" }),
    ).toThrowError(ApiError);
    expect(() =>
      requireAdmin({ name: "Admin", role: "admin" }),
    ).not.toThrow();
    expect(() =>
      requireSuperAdmin({ name: "Admin", role: "admin" }),
    ).toThrowError(ApiError);
    expect(() =>
      requireSuperAdmin({ name: "Super", role: "super_admin" }),
    ).not.toThrow();
  });
});

describe("CitizenGuideHelpers", () => {
  it("picks localized text with English fallback flag", () => {
    const label = { en: "Passport Office", si: "", ta: "கடவுச்சீட்டு அலுவலகம்" };
    expect(pickLocalized(label, "en-LK")).toEqual({
      text: "Passport Office",
      isFallback: false,
    });
    expect(pickLocalized(label, "si-LK")).toEqual({
      text: "Passport Office",
      isFallback: true,
    });
    expect(pickLocalized(label, "ta-LK")).toEqual({
      text: "கடவுச்சீட்டு அலுவலகம்",
      isFallback: false,
    });
  });

  it("resolves Google Maps href from maps_url, geo, or address", () => {
    const baseContact = {
      id: "ct_test",
      type: "office" as const,
      agency_id: null,
      label: { en: "Head Office", si: "", ta: "" },
      value: "Head Office",
      hours: "",
      address: { en: "Battaramulla", si: "", ta: "" },
      geo: null,
      maps_url: "",
      status: "active" as const,
      last_verified: "",
    };

    expect(
      resolveContactMapsHref(
        { ...baseContact, maps_url: "https://maps.app.goo.gl/abc" },
        "Battaramulla",
      ),
    ).toBe("https://maps.app.goo.gl/abc");

    expect(
      resolveContactMapsHref(
        { ...baseContact, geo: { lat: 6.9, lng: 79.92 } },
        "Battaramulla",
      ),
    ).toContain("6.9%2C79.92");

    expect(resolveContactMapsHref(baseContact, "Battaramulla")).toContain(
      "Battaramulla%2C%20Sri%20Lanka",
    );
  });
});
