"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { config, GUESS_MAX_DATE, GUESS_MIN_DATE } from "@/src/config";
import { formatSast, formatSastDate, sastDayKey } from "../lib/time";

type Guess = { id: string; name: string; guessedAt: number };
type Day = { key: string; ms: number; guesses: Guess[] };

/** Just the "HH:MM" part of a SAST timestamp. */
function timeOf(ms: number): string {
  return formatSast(ms).split(", ")[1];
}

export function PredictionsBoard() {
  const predictions = useQuery(api.predictions.getPredictions) as Guess[] | undefined;
  const dueKey = sastDayKey(Date.parse(`${config.dueDate}T00:00:00+02:00`));

  // The board can only show guesses the backend sends over Convex's WebSocket.
  // On a slow or blocked connection that query never resolves, so rather than
  // spin on "Loading…" forever, give up after a few seconds and offer a retry.
  // Convex re-subscribes automatically once the socket recovers, and `retry`
  // just re-arms the wait for a manual nudge.
  const [timedOut, setTimedOut] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (predictions !== undefined) {
      setTimedOut(false);
      return;
    }
    const id = setTimeout(() => setTimedOut(true), 8000);
    return () => clearTimeout(id);
  }, [predictions, attempt]);
  const retry = () => {
    setTimedOut(false);
    setAttempt((a) => a + 1);
  };

  // Group by SAST day and sort chronologically. Only days with guesses show.
  const days = useMemo<Day[]>(() => {
    const map = new Map<string, Day>();
    for (const g of predictions ?? []) {
      const key = sastDayKey(g.guessedAt);
      const day = map.get(key);
      if (day) day.guesses.push(g);
      else map.set(key, { key, ms: Date.parse(`${key}T00:00:00+02:00`), guesses: [g] });
    }
    return [...map.values()].sort((a, b) => a.ms - b.ms);
  }, [predictions]);

  const maxCount = days.reduce((m, d) => Math.max(m, d.guesses.length), 0);

  // Every day across the guess window, for the at-a-glance histogram.
  const overviewDays = useMemo(() => {
    const counts = new Map(days.map((d) => [d.key, d.guesses.length]));
    const start = Date.parse(`${GUESS_MIN_DATE}T00:00:00+02:00`);
    const end = Date.parse(`${GUESS_MAX_DATE}T00:00:00+02:00`);
    const out: { key: string; ms: number; count: number }[] = [];
    for (let ms = start; ms <= end; ms += 86_400_000) {
      const key = sastDayKey(ms);
      out.push({ key, ms, count: counts.get(key) ?? 0 });
    }
    return out;
  }, [days]);

  // Month labels under the histogram, sized to each month's share of the window.
  const monthSegments = useMemo(() => {
    const segs: { month: string; label: string; days: number }[] = [];
    for (const d of overviewDays) {
      const month = d.key.slice(0, 7); // "2026-08"
      const last = segs[segs.length - 1];
      if (last && last.month === month) last.days += 1;
      else segs.push({ month, label: formatSastDate(d.ms).split(" ")[2], days: 1 });
    }
    return segs;
  }, [overviewDays]);

  const count = predictions?.length ?? 0;

  return (
    <section className="rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-baby-100">
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-xl font-extrabold text-slate-800">The guesses so far</h2>
        {predictions && (
          <span className="text-sm font-bold text-baby-600">
            {count} {count === 1 ? "guess" : "guesses"}
          </span>
        )}
      </div>

      {predictions === undefined ? (
        timedOut ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <p className="text-sm font-semibold text-amber-700">
              We&apos;re having trouble reaching the server. Check your connection and try again.
            </p>
            <button
              type="button"
              onClick={retry}
              className="min-h-11 rounded-full bg-baby-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-baby-700"
            >
              Retry
            </button>
          </div>
        ) : (
          <p className="py-8 text-center text-slate-500">Loading the board…</p>
        )
      ) : count === 0 ? (
        <p className="py-8 text-center text-slate-500">
          No guesses yet. Be the first! <span aria-hidden>🎉</span>
        </p>
      ) : (
        <>
          {/* At-a-glance histogram across the whole window. Decorative: the
              tappable list below carries the same data accessibly. */}
          <div className="mb-5" aria-hidden>
            <div className="flex h-20 items-end gap-px border-b-2 border-baby-100">
              {overviewDays.map((d) => {
                const isDue = d.key === dueKey;
                // Empty days are a quiet baseline. The due date always shows a
                // pink tick (a small nub with no guesses, a full bar with them).
                if (d.count === 0) {
                  return isDue ? (
                    <div
                      key={d.key}
                      className="flex-1 rounded-t bg-pink-300"
                      style={{ height: "12%" }}
                    />
                  ) : (
                    <div key={d.key} className="flex-1" />
                  );
                }
                const h = Math.max(20, (d.count / maxCount) * 100);
                return (
                  <div
                    key={d.key}
                    className={`flex-1 rounded-t ${isDue ? "bg-pink-400" : "bg-baby-400"}`}
                    style={{ height: `${h}%` }}
                  />
                );
              })}
            </div>
            <div className="mt-1 flex text-[10px] font-bold uppercase tracking-wide text-slate-500">
              {monthSegments.map((s) => (
                <span key={s.month} style={{ width: `${(s.days / overviewDays.length) * 100}%` }}>
                  {s.label}
                </span>
              ))}
            </div>
            <p className="mt-1.5 text-center text-[11px] text-slate-500">
              <span className="mr-1 inline-block h-2 w-0.5 translate-y-px rounded bg-pink-300" />
              due date (9 Sep)
            </p>
          </div>

          {/* Every guess, grouped by day. Small enough to show all at once. */}
          <div className="flex flex-col gap-4">
            {days.map((day) => {
              const isDue = day.key === dueKey;
              const sorted = [...day.guesses].sort((a, b) => a.guessedAt - b.guessedAt);
              return (
                <div key={day.key}>
                  <h3 className="mb-1.5 flex items-center gap-2 px-1">
                    <span
                      className={`text-sm font-extrabold ${isDue ? "text-pink-500" : "text-slate-700"}`}
                    >
                      {formatSastDate(day.ms)}
                    </span>
                    {isDue && (
                      <span className="rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-pink-500">
                        due date
                      </span>
                    )}
                  </h3>
                  <ul
                    className={`divide-y overflow-hidden rounded-2xl ${
                      isDue ? "divide-pink-100 bg-pink-50/60" : "divide-baby-100 bg-baby-50"
                    }`}
                  >
                    {sorted.map((g) => (
                      <li
                        key={g.id}
                        className="flex items-baseline justify-between gap-3 px-4 py-2.5 text-sm"
                      >
                        <span className="truncate font-semibold text-slate-700">{g.name}</span>
                        <span className="shrink-0 tabular-nums text-slate-500">
                          {timeOf(g.guessedAt)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
