export type Guess = { id: string; name: string; guessedAt: number };
export type Ranked = Guess & { diff: number; rank: number; isWinner: boolean };

/**
 * Rank guesses by absolute distance from the real birth time.
 *
 * Uses competition ranking (1, 1, 3, ...) so tied guesses share a rank, and
 * every guess tied for closest is a winner. Ties are realistic here because the
 * form defaults to the due date at noon, so several people may submit the same
 * guess.
 */
export function rankPredictions(guesses: Guess[], actualBirthAt: number): Ranked[] {
  const withDiff = guesses
    .map((g) => ({ ...g, diff: Math.abs(g.guessedAt - actualBirthAt) }))
    .sort((a, b) => a.diff - b.diff);

  if (withDiff.length === 0) return [];
  const minDiff = withDiff[0].diff;

  return withDiff.map((g) => ({
    ...g,
    // 1 + how many guesses are strictly closer than this one.
    rank: 1 + withDiff.filter((o) => o.diff < g.diff).length,
    isWinner: g.diff === minDiff,
  }));
}
