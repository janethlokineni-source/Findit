import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { scoreFuzzyAnswer, scoreDecoyAnswer } from './fuzzy.ts';
import { buildVerificationQuestions, evaluateClaimAnswers } from './questions.ts';

describe('Detective Verification Engine', () => {
  it('scores fuzzy answers accurately with typos and token overlap', () => {
    assert.ok(scoreFuzzyAnswer('astronaut sticker on lid', 'there is an astronaut sticker on the lid') > 0.85);
    assert.ok(scoreFuzzyAnswer('hydroflask 32oz', 'completely wrong answer') < 0.25);
  });

  it('catches guessers on decoy questions', () => {
    assert.equal(scoreDecoyAnswer('No, there was no orange handle'), 1.0);
    assert.equal(scoreDecoyAnswer('Yes it had an orange cord'), 0.0);
  });

  it('verifies true owner and rejects guesser', async () => {
    const questions = buildVerificationQuestions({
      category: 'bottle',
      secretDetails: ['Astronaut NASA sticker near the base', 'Small dent on bottom right'],
      hiddenDetail: 'Initials J.K. written in sharpie under the cap',
    });

    assert.equal(questions.length, 3);

    const ownerResult = await evaluateClaimAnswers(questions, {
      q_hidden_1: 'Initials JK in sharpie under cap',
      q_secret_1: 'NASA astronaut sticker near base',
      q_decoy: 'No, no neon orange handle',
    });
    assert.ok(ownerResult.trustScore >= 70);
    assert.equal(ownerResult.verdict, 'verified');

    const guesserResult = await evaluateClaimAnswers(questions, {
      q_hidden_1: 'Maybe a scratch on the side',
      q_secret_1: 'Plain blue nothing special',
      q_decoy: 'Yes, it has the orange paracord handle',
    });
    assert.ok(guesserResult.trustScore < 45);
    assert.equal(guesserResult.verdict, 'rejected');
  });
});
