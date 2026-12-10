import { bootstrapSchema } from '@/domain/public';
import { documentRead } from './read';
export function getBootstrap(uid: string, force = false) {
  return documentRead(uid, 'publicConfig', 'bootstrap', bootstrapSchema, 24 * 60 * 60_000, force);
}
