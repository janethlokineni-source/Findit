import { scoreFuzzyAnswer, scoreDecoyAnswer } from './fuzzy.ts';
import { optionalAiJudgeAnswer } from '../ai.ts';

export interface VerificationQuestion {
  id: string;
  prompt: string;
  source: 'secret' | 'hidden' | 'decoy';
  expectedAnswer: string; // Stored server-side only, NEVER sent to client
}

export interface PublicQuestion {
  id: string;
  prompt: string;
  hint?: string;
}

const DECOY_POOL: Record<string, string> = {
  bottle: 'Is there a bright neon-orange paracord handle attached to the cap?',
  phone: 'Does the phone have a holographic unicorn sticker on the back?',
  wallet: 'Is there a silver chain clipped to the outside corner of the wallet?',
  keys: 'Is there a brass whistle attached to the keyring?',
  bag: 'Does the bag have a neon-green rain cover zipped into the bottom?',
  'ID card': 'Is the ID card inside a bright yellow lanyard with a star badge?',
  earphones: 'Is there a red silicone carabiner hooked onto the charging case?',
  laptop: 'Does the laptop have a large fluorescent pink sticker on the trackpad?',
  book: 'Is there a purple ribbon bookmark glued inside the back cover?',
  other: 'Is there a bright neon-orange luggage tag tied to it?',
};

/**
 * Generates 3 verification questions from:
 * 1) Owner's secret details (if linked lost item exists)
 * 2) Finder's hidden detail (if present on found item)
 * 3) Always includes 1 decoy/trick question to catch guessers.
 */
export function buildVerificationQuestions(params: {
  category: string;
  secretDetails: string[];
  hiddenDetail: string;
}): VerificationQuestion[] {
  const questions: VerificationQuestion[] = [];

  if (params.hiddenDetail.trim()) {
    questions.push({
      id: 'q_hidden_1',
      prompt:
        'Describe the distinguishing mark, sticker, or hidden detail on this item that was NOT shown in the public listing.',
      source: 'hidden',
      expectedAnswer: params.hiddenDetail.trim(),
    });
  }

  for (let i = 0; i < params.secretDetails.length && questions.length < 2; i++) {
    const detail = params.secretDetails[i]?.trim();
    if (!detail) continue;
    questions.push({
      id: `q_secret_${i + 1}`,
      prompt:
        i === 0
          ? 'What private identifying detail (sticker, scratch, engraving, or contents) did you record for this item?'
          : 'Can you share a second private detail (e.g. inside contents, serial/last 4 digits, or wear mark)?',
      source: 'secret',
      expectedAnswer: detail,
    });
  }

  // Fallback if neither hidden detail nor secret details were provided
  if (questions.length === 0) {
    questions.push({
      id: 'q_fallback_1',
      prompt: 'Describe a specific wear mark, scratch, or personal detail on this item.',
      source: 'hidden',
      expectedAnswer: params.category,
    });
  }

  // Ensure 2 real questions + 1 decoy = 3 total
  if (questions.length === 1 && params.secretDetails.length > 0 && params.hiddenDetail.trim()) {
    // Already covered above, but just in case
  }

  const decoyPrompt =
    DECOY_POOL[params.category] || DECOY_POOL.other;
  questions.push({
    id: 'q_decoy',
    prompt: decoyPrompt,
    source: 'decoy',
    expectedAnswer: 'no',
  });

  // If only 2 questions so far (e.g. only 1 secret or only 1 hidden), add a brand/contents confirmation
  if (questions.length < 3) {
    questions.splice(1, 0, {
      id: 'q_extra',
      prompt: 'Roughly what time/spot did you last have this item, or what else was near it?',
      source: 'secret',
      expectedAnswer: params.hiddenDetail || params.secretDetails[0] || params.category,
    });
  }

  return questions.slice(0, 3);
}

export function toPublicQuestions(questions: VerificationQuestion[]): PublicQuestion[] {
  return questions.map((q) => ({
    id: q.id,
    prompt: q.prompt,
  }));
}

export async function evaluateClaimAnswers(
  questions: VerificationQuestion[],
  answers: Record<string, string>
): Promise<{
  trustScore: number;
  verdict: 'verified' | 'manual_review' | 'rejected';
  perQuestionScores: Array<{ id: string; score: number }>;
}> {
  const perQuestionScores: Array<{ id: string; score: number }> = [];
  let weightedSum = 0;
  let totalWeight = 0;

  for (const q of questions) {
    const userAnswer = answers[q.id] || '';
    let score = 0;

    if (q.source === 'decoy') {
      score = scoreDecoyAnswer(userAnswer);
      weightedSum += score * 0.25;
      totalWeight += 0.25;
    } else {
      score = scoreFuzzyAnswer(q.expectedAnswer, userAnswer);
      // Optional AI judge boost if API key is configured and deterministic score is borderline
      if (score >= 0.2 && score < 0.85) {
        const ai = await optionalAiJudgeAnswer({
          question: q.prompt,
          expectedSecret: q.expectedAnswer,
          claimantAnswer: userAnswer,
        });
        if (ai) {
          score = Math.max(score, 0.5 * score + 0.5 * ai.score);
        }
      }
      const w = q.source === 'hidden' ? 0.45 : 0.35;
      weightedSum += score * w;
      totalWeight += w;
    }

    perQuestionScores.push({
      id: q.id,
      score: Math.round(score * 100),
    });
  }

  const trustScore =
    totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) : 0;

  let verdict: 'verified' | 'manual_review' | 'rejected';
  if (trustScore >= 70) {
    verdict = 'verified';
  } else if (trustScore >= 45) {
    verdict = 'manual_review';
  } else {
    verdict = 'rejected';
  }

  return { trustScore, verdict, perQuestionScores };
}
