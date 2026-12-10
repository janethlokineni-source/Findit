/**
 * Optional AI enhancement layer.
 * Uses GEMINI_API_KEY or OLLAMA_URL if configured; otherwise returns null
 * so the built-in deterministic NLP & fuzzy verification engine handles everything.
 * Never throws or crashes when keys are absent.
 */

export async function optionalAiJudgeAnswer(params: {
  question: string;
  expectedSecret: string;
  claimantAnswer: string;
}): Promise<{ score: number; reasoning: string } | null> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const ollamaUrl = process.env.OLLAMA_URL?.trim();

  if (!geminiKey && !ollamaUrl) {
    return null;
  }

  const prompt = `You are a lost-and-found verification detective.
Compare the claimant's answer against the true secret detail.
Question asked: "${params.question}"
True secret detail: "${params.expectedSecret}"
Claimant answer: "${params.claimantAnswer}"
Reply ONLY with valid JSON: {"score": <number 0..1>, "reasoning": "<short 1-sentence reason>"}`;

  try {
    if (geminiKey) {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.1 },
          }),
          signal: AbortSignal.timeout(4500),
        }
      );
      if (!res.ok) return null;
      const data = await res.json();
      const text: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (typeof parsed.score === 'number') {
          return {
            score: Math.max(0, Math.min(1, parsed.score)),
            reasoning: String(parsed.reasoning || 'AI semantic match'),
          };
        }
      }
    }

    if (ollamaUrl) {
      const res = await fetch(`${ollamaUrl.replace(/\/$/, '')}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'llama3.2',
          prompt,
          stream: false,
        }),
        signal: AbortSignal.timeout(4500),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const text: string = data?.response || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (typeof parsed.score === 'number') {
          return {
            score: Math.max(0, Math.min(1, parsed.score)),
            reasoning: String(parsed.reasoning || 'Local AI semantic match'),
          };
        }
      }
    }
  } catch {
    return null;
  }

  return null;
}
