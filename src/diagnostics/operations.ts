export interface OperationEstimate { serverRequests: number; documentsRead: number; writes: number; deletes: number; cacheHits: number }
const totals = new Map<string, OperationEstimate>();
export function recordOperation(key: string, delta: Partial<OperationEstimate>) {
  if (!import.meta.env.DEV) return;
  const count = totals.get(key) ?? { serverRequests: 0, documentsRead: 0, writes: 0, deletes: 0, cacheHits: 0 };
  count.serverRequests += delta.serverRequests ?? 0;
  count.documentsRead += delta.documentsRead ?? 0;
  count.writes += delta.writes ?? 0;
  count.deletes += delta.deletes ?? 0;
  count.cacheHits += delta.cacheHits ?? 0;
  totals.set(key, count);
  // No document content, user identifiers, tokens, or raw search text in diagnostics.
  // eslint-disable-next-line no-console
  console.debug('[Firestore estimate]', key, { ...count });
}
export function operationEstimates() { return Object.fromEntries(Array.from(totals, ([key, value]) => [key, { ...value }])); }
