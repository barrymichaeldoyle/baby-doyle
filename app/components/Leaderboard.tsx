"use client";

import { useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { formatDiff, formatSast } from "../lib/time";

type Guess = { id: string; name: string; guessedAt: number };
type Ranked = Guess & { diff: number; rank: number };

export function Leaderboard({ actualBirthAt }: { actualBirthAt: number }) {
  const predictions = useQuery(api.predictions.getPredictions) as Guess[] | undefined;

  const ranked = useMemo<Ranked[]>(() => {
    if (!predictions) return [];
    return [...predictions]
      .map((g) => ({ ...g, diff: Math.abs(g.guessedAt - actualBirthAt) }))
      .sort((a, b) => a.diff - b.diff)
      .map((g, i) => ({ ...g, rank: i + 1 }));
  }, [predictions, actualBirthAt]);

  return (
    <section className="rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-baby-100">
      <h2 className="mb-1 text-xl font-extrabold text-slate-800">🏆 Leaderboard</h2>
      <p className="mb-4 text-sm text-slate-500">Closest guess to the real arrival wins!</p>

      {predictions === undefined ? (
        <p className="py-8 text-center text-slate-400">Loading results…</p>
      ) : ranked.length === 0 ? (
        <p className="py-8 text-center text-slate-500">No guesses were made.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {ranked.map((g) => {
            const winner = g.rank === 1;
            return (
              <li
                key={g.id}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
                  winner ? "bg-baby-50 ring-2 ring-baby-300" : "bg-white ring-1 ring-baby-100"
                }`}
              >
                <span
                  className={`w-8 shrink-0 text-center text-lg font-extrabold ${
                    winner ? "text-baby-600" : "text-slate-400"
                  }`}
                >
                  {winner ? "🏆" : g.rank}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-slate-800">{g.name}</p>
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
