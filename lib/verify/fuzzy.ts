/**
 * Fuzzy string matching for Detective Verification:
 * Combines normalized exact/substring match, token overlap (Jaccard + containment),
 * and Levenshtein edit similarity.
 */

export function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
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

export function levenshteinSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return Math.max(0, 1 - levenshteinDistance(a, b) / maxLen);
}

const FILLER_WORDS = new Set([
  'a', 'an', 'the', 'it', 'is', 'was', 'has', 'have', 'with', 'on', 'in', 'my',
  'there', 'are', 'of', 'to', 'and', 'some', 'little', 'small', 'big',
]);

export function tokenOverlapScore(expected: string, actual: string): number {
  const expTokens = normalizeAnswer(expected)
    .split(' ')
    .filter((t) => t.length > 1 && !FILLER_WORDS.has(t));
  const actTokens = normalizeAnswer(actual)
    .split(' ')
    .filter((t) => t.length > 1 && !FILLER_WORDS.has(t));

  if (expTokens.length === 0 || actTokens.length === 0) return 0;

  const actSet = new Set(actTokens);
  let matched = 0;
  for (const et of expTokens) {
    if (actSet.has(et)) {
      matched += 1;
    } else {
      // Allow slight typo per token
      for (const at of actTokens) {
        if (at.length >= 4 && et.length >= 4 && levenshteinSimilarity(et, at) >= 0.78) {
          matched += 0.85;
          break;
        }
      }
    }
  }

  return Math.min(1, matched / expTokens.length);
}

export function scoreFuzzyAnswer(expected: string, actual: string): number {
  const exp = normalizeAnswer(expected);
  const act = normalizeAnswer(actual);
  if (!exp || !act) return 0;
  if (exp === act) return 1.0;
  if (act.includes(exp) || exp.includes(act)) return 0.92;

  const tok = tokenOverlapScore(exp, act);
  const lev = levenshteinSimilarity(exp, act);
  return Math.max(tok, 0.65 * tok + 0.35 * lev);
}

const NEGATION_TOKENS = ['no', 'none', 'nope', 'not', 'nothing', 'neither', 'never', 'absent', 'false', 'didnt', 'doesnt', 'isnt', 'wasnt'];

/**
 * Scores a decoy/trick question where the true answer is "none / not present".
 * Guessers who say "yes" or invent details fail; honest owners who deny it pass.
 */
export function scoreDecoyAnswer(actual: string): number {
  const norm = normalizeAnswer(actual);
  if (!norm) return 0.1;
  const words = norm.split(' ');
  const hasNegation = words.some((w) => NEGATION_TOKENS.includes(w));
  if (hasNegation) return 1.0;
  if (norm.startsWith('yes') || norm.startsWith('yeah') || norm.startsWith('yep')) {
    return 0.0;
  }
  return 0.25;
}
