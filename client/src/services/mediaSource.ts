import { api } from "./api";
import { usesFirebase } from "./backendMode";

export async function saveImage(source: File | string) {
  if (usesFirebase && typeof source === "string") {
    const { registerImageUrl } = await import("./firebase/media");
    return registerImageUrl(source);
  }
  if (typeof source === "string") throw new Error("Choose an image file.");
  return api.uploadMedia(source);
}
