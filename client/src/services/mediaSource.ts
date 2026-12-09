import { api } from "./api";

export async function saveImage(source: File) {
  return api.uploadMedia(source);
}
