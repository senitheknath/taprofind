import { create } from 'zustand';
interface SyncState { error: unknown; busy: boolean; retry: number; requestRetry(): void; setStatus(busy: boolean, error?: unknown): void }
export const useProfileSyncState = create<SyncState>((set) => ({
  error: null, busy: false, retry: 0,
  requestRetry: () => set((state) => ({ retry: state.retry + 1, error: null })),
  setStatus: (busy, error = null) => set({ busy, error }),
}));
