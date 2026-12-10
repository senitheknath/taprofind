import { guideSchema, idSchema } from '@/domain/public';
import { documentRead } from './read';
export function getGuide(uid: string, catalogId: string, force = false) {
  idSchema.parse(catalogId);
  return documentRead(uid, 'publicGuideDetails', catalogId, guideSchema, 60 * 60_000, force);
}
