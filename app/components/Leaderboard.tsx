"use client";

import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { type Guess, rankPredictions } from "../lib/leaderboard";
import { formatDiff, formatSast } from "../lib/time";

export function Leaderboard({
  actualBirthAt,
  viewerToken,
}: {
  actualBirthAt: number;
  viewerToken: string;
}) {
  const predictions = useQuery(api.predictions.getPredictions) as Guess[] | undefined;
  // Resolves who's viewing from their "?t=" email link, so we can point out
  // their own guess. The token is a capability minted for one guest, so this
  // never exposes anyone else's guess.
  const viewer = useQuery(
    api.predictions.getByToken,
    viewerToken ? { token: viewerToken } : "skip",
  );

  const ranked = useMemo(
    () => (predictions ? rankPredictions(predictions, actualBirthAt) : []),
    [predictions, actualBirthAt],
  );

  return (
    <section className="rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-baby-100">
      <h2 className="mb-4 text-xl font-extrabold text-slate-800">🏆 Leaderboard</h2>

      {predictions === undefined ? (
        <p className="py-8 text-center text-slate-500">Loading results…</p>
      ) : ranked.length === 0 ? (
        <p className="py-8 text-center text-slate-500">No guesses were made.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {ranked.map((g) => {
            const winner = g.isWinner;
            const isYou = viewer !== null && viewer !== undefined && viewer.id === g.id;
            return (
              <li
                key={g.id}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
                  winner
                    ? "bg-baby-50 ring-2 ring-baby-300"
                    : isYou
                      ? "bg-baby-50 ring-2 ring-slate-300"
                      : "bg-white ring-1 ring-baby-100"
                }`}
              >
                <span
                  className={`w-8 shrink-0 text-center text-lg font-extrabold ${
                    winner ? "text-baby-600" : "text-slate-500"
                  }`}
                >
                  {winner ? "🏆" : g.rank}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-slate-800">
                    {g.name}
                    {isYou && (
                      <span className="ml-2 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-600">
                        You
                      </span>
                    )}
                  </p>
                  <p className="truncate text-xs text-slate-500">{formatSast(g.guessedAt)}</p>
                </div>
                <span
                  className={`shrink-0 text-right text-sm font-semibold ${
                    winner ? "text-baby-600" : "text-slate-500"
                  }`}
                >
                  {formatDiff(g.diff)}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
