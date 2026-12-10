const memoryStore = new Map<string, string>();

function getLocalStorage(): Storage | null {
  try {
    if (
      typeof window !== 'undefined' &&
      window.localStorage &&
      typeof window.localStorage.getItem === 'function'
    ) {
      return window.localStorage;
    }
  } catch {
    // Private browsing or blocked storage — fall back to memory.
  }
  return null;
}

export const webStorage = {
  async getItem(key: string): Promise<string | null> {
    const ls = getLocalStorage();
    if (ls) {
      try {
        return ls.getItem(key);
      } catch {
        // Fallback
      }
    }
    return memoryStore.get(key) ?? null;
  },

  async setItem(key: string, value: string): Promise<void> {
    const ls = getLocalStorage();
    if (ls) {
      try {
        ls.setItem(key, value);
        return;
      } catch {
        // Quota exceeded or blocked
      }
    }
    memoryStore.set(key, value);
  },

  async removeItem(key: string): Promise<void> {
    const ls = getLocalStorage();
    if (ls) {
      try {
        ls.removeItem(key);
        return;
      } catch {
        // Fallback
      }
    }
    memoryStore.delete(key);
  },

  async getAllKeys(): Promise<string[]> {
    const ls = getLocalStorage();
    if (ls) {
      try {
        const keys: string[] = [];
        for (let i = 0; i < ls.length; i++) {
          const k = ls.key(i);
          if (k !== null) keys.push(k);
        }
        return keys;
      } catch {
        // Fallback
      }
    }
    return Array.from(memoryStore.keys());
  },

  async multiRemove(keys: readonly string[]): Promise<void> {
    for (const key of keys) {
      await webStorage.removeItem(key);
    }
  },
};
