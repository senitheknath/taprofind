// Read caches offline; require connectivity before queuing citizen mutations.
export async function requireConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw Object.assign(new Error('Reconnect before saving changes.'), { code: 'app/offline' });
  }
}
