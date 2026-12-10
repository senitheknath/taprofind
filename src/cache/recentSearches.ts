import AsyncStorage from '@react-native-async-storage/async-storage';
import { sanitizeQuery } from '@/utils/sanitizeQuery';
export async function readRecentSearches(uid: string): Promise<string[]> {
  try {
    const value: unknown = JSON.parse((await AsyncStorage.getItem('taprofind:content:v1:' + uid + ':recent')) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.length <= 100).slice(0, 10) : [];
  } catch { return []; }
}
let writeQueue = Promise.resolve();
export function flushRecentSearches() { return writeQueue.catch(() => undefined); }
export function rememberSearch(uid: string, raw: string) {
  const value = sanitizeQuery(raw).normalize('NFC');
  if (Array.from(value).length < 2) return Promise.resolve();
  writeQueue = writeQueue.catch(() => undefined).then(async () => {
    const values = await readRecentSearches(uid);
    const next = [value, ...values.filter((entry) => entry.toLocaleLowerCase() !== value.toLocaleLowerCase())].slice(0, 10);
    await AsyncStorage.setItem('taprofind:content:v1:' + uid + ':recent', JSON.stringify(next));
  });
  return writeQueue;
}
export function clearRecentSearches(uid: string) {
  writeQueue = writeQueue.catch(() => undefined).then(async () => {
    await AsyncStorage.removeItem('taprofind:content:v1:' + uid + ':recent');
  });
  return writeQueue;
}
