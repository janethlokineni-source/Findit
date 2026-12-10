/**
 * Evaluates time plausibility between lostTime and foundTime.
 * - A found item generally cannot be found significantly before it was lost.
 * - We allow a 15-minute grace window for approximate user reporting.
 * - Score decays smoothly as the time gap grows.
 */
export function computeTimeScore(
  lostTimeIso: string,
  foundTimeIso: string
): { score: number; gapHours: number; plausible: boolean } {
  const lostMs = new Date(lostTimeIso).getTime();
  const foundMs = new Date(foundTimeIso).getTime();

  if (Number.isNaN(lostMs) || Number.isNaN(foundMs)) {
    return { score: 0.5, gapHours: 0, plausible: true };
  }

  const diffMs = foundMs - lostMs;
  const gapHours = diffMs / (1000 * 60 * 60);

  // Found more than 15 minutes before it was reported lost -> implausible
  if (diffMs < -15 * 60 * 1000) {
    return {
      score: 0.05,
      gapHours: Math.round(gapHours * 10) / 10,
      plausible: false,
    };
  }

  const absHours = Math.max(0, gapHours);
  let score: number;
  if (absHours <= 2) score = 1.0;
  else if (absHours <= 6) score = 0.92;
  else if (absHours <= 24) score = 0.8;
  else if (absHours <= 72) score = 0.62;
  else if (absHours <= 168) score = 0.42;
  else if (absHours <= 720) score = 0.22;
  else score = 0.1;

  return {
    score,
    gapHours: Math.round(absHours * 10) / 10,
    plausible: true,
  };
}
