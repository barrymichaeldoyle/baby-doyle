// @vitest-environment node
import { describe, expect, test } from "vitest";
import { rankPredictions } from "./leaderboard";

const BIRTH = Date.parse("2026-09-11T14:35:00+02:00");
const g = (id: string, iso: string) => ({ id, name: id, guessedAt: Date.parse(iso) });

describe("rankPredictions", () => {
  test("orders by absolute distance from the birth time", () => {
    const ranked = rankPredictions(
      [
        g("far", "2026-09-15T00:00:00+02:00"), // days off
        g("close", "2026-09-11T15:00:00+02:00"), // +25 min
        g("early", "2026-09-11T14:00:00+02:00"), // -35 min
      ],
      BIRTH,
    );
    expect(ranked.map((r) => r.id)).toEqual(["close", "early", "far"]);
    expect(ranked[0].rank).toBe(1);
    expect(ranked[0].isWinner).toBe(true);
  });

  test("counts a guess before and after equally (absolute distance)", () => {
    const ranked = rankPredictions(
      [
        g("plus25", "2026-09-11T15:00:00+02:00"), // +25 min
        g("minus25", "2026-09-11T14:10:00+02:00"), // -25 min
      ],
      BIRTH,
    );
    expect(ranked.every((r) => r.isWinner)).toBe(true);
    expect(ranked.map((r) => r.rank)).toEqual([1, 1]);
  });

  test("ties share a rank and all closest guesses win (competition ranking)", () => {
    const ranked = rankPredictions(
      [
        g("tieA", "2026-09-11T14:35:00+02:00"), // exact
        g("tieB", "2026-09-11T14:35:00+02:00"), // exact
        g("third", "2026-09-11T16:35:00+02:00"), // 2 hrs off
      ],
      BIRTH,
    );
    const winners = ranked
      .filter((r) => r.isWinner)
      .map((r) => r.id)
      .sort();
    expect(winners).toEqual(["tieA", "tieB"]);
    expect(ranked.find((r) => r.id === "third")?.rank).toBe(3); // 1, 1, 3
    expect(ranked.find((r) => r.id === "third")?.isWinner).toBe(false);
  });

  test("empty input yields no ranking", () => {
    expect(rankPredictions([], BIRTH)).toEqual([]);
  });
});
