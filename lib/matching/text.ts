import { canonicalizeToken } from './synonyms.ts';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'was', 'in', 'on', 'at', 'of', 'to', 'for', 'with',
  'by', 'from', 'my', 'i', 'it', 'this', 'that', 'near', 'around', 'found',
  'lost', 'missing', 'left', 'dropped', 'someone', 'item', 'very', 'has', 'had',
]);

export function tokenizeAndExpand(text: string): string[] {
  if (!text) return [];
  const rawTokens = text
    .toLowerCase()
    .split(/[\s,.;:!?/\\()\-_'"]+/)
    .filter(Boolean);

  const result: string[] = [];
  for (const raw of rawTokens) {
    if (STOP_WORDS.has(raw) || raw.length < 2) continue;
    const canon = canonicalizeToken(raw);
    if (canon) {
      result.push(canon);
      if (canon !== raw) {
        result.push(raw);
      }
    }
  }
  return result;
}

/**
 * Computes TF-IDF weighted cosine similarity between two documents.
 * Accepts optional corpus documents to compute sharper IDF weights;
 * falls back to 2-doc IDF when no corpus is provided.
 */
export function computeTextSimilarity(
  textA: string,
  textB: string,
  corpusTexts: string[] = []
): number {
  const tokensA = tokenizeAndExpand(textA);
  const tokensB = tokenizeAndExpand(textB);

  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const docs = [tokensA, tokensB, ...corpusTexts.map((t) => tokenizeAndExpand(t))];
  const totalDocs = docs.length;

  const vocab = new Set([...tokensA, ...tokensB]);
  const df = new Map<string, number>();

  for (const term of vocab) {
    let count = 0;
    for (const doc of docs) {
      if (doc.includes(term)) count++;
    }
    df.set(term, count);
  }

  const tfA = new Map<string, number>();
  for (const t of tokensA) tfA.set(t, (tfA.get(t) || 0) + 1);

  const tfB = new Map<string, number>();
  for (const t of tokensB) tfB.set(t, (tfB.get(t) || 0) + 1);

  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (const term of vocab) {
    const idf =
      totalDocs <= 2
        ? 1
        : Math.log((totalDocs + 1) / ((df.get(term) || 1) + 1)) + 1;
    const wA = ((tfA.get(term) || 0) / tokensA.length) * idf;
    const wB = ((tfB.get(term) || 0) / tokensB.length) * idf;
    dot += wA * wB;
    magA += wA * wA;
    magB += wB * wB;
  }

  if (magA === 0 || magB === 0) return 0;
  return Math.max(0, Math.min(1, dot / (Math.sqrt(magA) * Math.sqrt(magB))));
}
