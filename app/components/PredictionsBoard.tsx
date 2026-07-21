"use client";

import { useMemo, useState } from "react";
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

  const [selected, setSelected] = useState<string | null>(null);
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
        <p className="py-8 text-center text-slate-400">Loading the board…</p>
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
            <div className="mt-1 flex text-[10px] font-bold uppercase tracking-wide text-slate-400">
              {monthSegments.map((s) => (
                <span key={s.month} style={{ width: `${(s.days / overviewDays.length) * 100}%` }}>
                  {s.label}
                </span>
              ))}
            </div>
            <p className="mt-1.5 text-center text-[11px] text-slate-400">
              <span className="mr-1 inline-block h-2 w-0.5 translate-y-px rounded bg-pink-300" />
              due date (9 Sep)
            </p>
          </div>

          <p className="mb-3 text-sm text-slate-500">
            Tap a day below to see who picked it <span aria-hidden>💙</span>
          </p>

          <ul className="flex flex-col gap-1.5">
            {days.map((day) => {
              const n = day.guesses.length;
              const isDue = day.key === dueKey;
              const isOpen = selected === day.key;
              const accent = isDue ? "ring-pink-200" : "ring-baby-200";
              return (
                <li
                  key={day.key}
                  className={`overflow-hidden rounded-2xl transition-shadow ${
                    isOpen ? `ring-2 ${accent}` : isDue ? `ring-2 ${accent}` : ""
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelected(isOpen ? null : day.key)}
                    aria-expanded={isOpen}
                    aria-label={`${formatSastDate(day.ms)}${isDue ? " (due date)" : ""}, ${n} ${n === 1 ? "guess" : "guesses"}`}
                    className={`flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left transition-colors ${
                      isOpen ? "bg-baby-100" : "bg-baby-50 hover:bg-baby-100"
                    }`}
                  >
                    <span className="w-24 shrink-0 text-sm font-bold text-slate-700">
                      {formatSastDate(day.ms)}
                      {isDue && (
                        <span className="block text-[10px] font-bold text-pink-500">due date</span>
                      )}
                    </span>
                    <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-white">
                      <span
                        className={`absolute inset-y-0 left-0 rounded-full ${isDue ? "bg-pink-300" : "bg-baby-400"}`}
                        style={{ width: `${Math.max(12, (n / maxCount) * 100)}%` }}
                      />
                    </span>
                    <span className="w-5 shrink-0 text-right text-base font-extrabold text-baby-600">
                      {n}
                    </span>
                  </button>

                  {/* Height animates via grid-template-rows 0fr -> 1fr. Reduced
                    motion is handled globally in globals.css. */}
                  <div
                    className={`grid transition-[grid-template-rows] duration-300 ease-out ${
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <ul
                        className={`flex flex-col gap-1.5 border-t px-4 py-3 pl-6 transition-opacity duration-200 ${
                          isDue ? "border-pink-100 bg-pink-50/50" : "border-baby-100 bg-white"
                        } ${isOpen ? "opacity-100" : "opacity-0"}`}
                      >
                        {[...day.guesses]
                          .sort((a, b) => a.guessedAt - b.guessedAt)
                          .map((g) => (
                            <li
                              key={g.id}
                              className="flex items-center justify-between gap-3 text-sm"
                            >
                              <span className="truncate font-semibold text-slate-700">
                                {g.name}
                              </span>
                              <span className="shrink-0 tabular-nums text-slate-500">
                                {timeOf(g.guessedAt)}
                              </span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
