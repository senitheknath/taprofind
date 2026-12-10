function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = 1 + Math.min(prev, dp[j], dp[j - 1]);
      }
      prev = temp;
    }
  }
  return dp[n];
}

function normalizeForSearch(value: string): string {
  return value.normalize('NFC').toLowerCase().trim();
}

/**
 * Computes a fuzzy match score (0 = no match, higher = better match).
 * Supports Latin, Sinhala, and Tamil Unicode strings, with typo tolerance.
 */
export function fuzzyMatchScore(query: string, candidateFields: string[]): number {
  const q = normalizeForSearch(query);
  if (!q) return 1;

  const qCompact = q.replace(/[\s\-().+]/g, '');
  const qTokens = q.split(/\s+/).filter(Boolean);
  let best = 0;

  for (const rawField of candidateFields) {
    if (!rawField) continue;
    const field = normalizeForSearch(rawField);
    if (!field) continue;

    if (field === q) {
      best = Math.max(best, 100);
      continue;
    }
    if (field.startsWith(q)) {
      best = Math.max(best, 85);
      continue;
    }
    if (field.includes(q)) {
      best = Math.max(best, 72);
      continue;
    }

    const fieldCompact = field.replace(/[\s\-().+]/g, '');
    if (qCompact.length >= 3 && fieldCompact.includes(qCompact)) {
      best = Math.max(best, 68);
      continue;
    }

    // Token-level and typo-tolerant matching
    const fieldTokens = field.split(/[\s,./-]+/).filter(Boolean);
    let tokenScoreSum = 0;
    let matchedTokens = 0;

    for (const qt of qTokens) {
      let tokenBest = 0;
      for (const ft of fieldTokens) {
        if (ft === qt) {
          tokenBest = Math.max(tokenBest, 60);
        } else if (ft.startsWith(qt)) {
          tokenBest = Math.max(tokenBest, 50);
        } else if (ft.includes(qt)) {
          tokenBest = Math.max(tokenBest, 40);
        } else if (qt.length >= 3 && Math.abs(ft.length - qt.length) <= 2) {
          const maxDist = qt.length >= 6 ? 2 : 1;
          const dist = levenshtein(qt, ft);
          if (dist <= maxDist) {
            tokenBest = Math.max(tokenBest, 35 - dist * 8);
          }
        }
      }
      if (tokenBest > 0) {
        matchedTokens++;
        tokenScoreSum += tokenBest;
      }
    }

    if (matchedTokens === qTokens.length && matchedTokens > 0) {
      best = Math.max(best, Math.round(tokenScoreSum / qTokens.length));
    } else if (q.length >= 4 && field.length >= 4) {
      // Single-word typo fallback against whole field
      const dist = levenshtein(q, field.slice(0, Math.min(field.length, q.length + 2)));
      const maxDist = q.length >= 7 ? 2 : 1;
      if (dist <= maxDist) {
        best = Math.max(best, 30 - dist * 8);
      }
    }
  }

  return best;
}
