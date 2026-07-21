"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { config } from "@/src/config";
import { formatSast, formatSastDate, sastDayKey } from "../lib/time";

type Guess = { id: string; name: string; guessedAt: number };

const RANGE_START = "2026-08-01";
const RANGE_END = "2026-10-31";
const DAY_MS = 86_400_000;

// Pre-computed list of every SAST day in the board range.
function buildDays(): { key: string; ms: number }[] {
  const start = Date.parse(`${RANGE_START}T00:00:00+02:00`);
  const end = Date.parse(`${RANGE_END}T00:00:00+02:00`);
  const days: { key: string; ms: number }[] = [];
  for (let ms = start; ms <= end; ms += DAY_MS) {
    days.push({ key: sastDayKey(ms), ms });
  }
  return days;
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-baby-100">
      {children}
    </section>
  );
}

export function PredictionsBoard() {
  const predictions = useQuery(api.predictions.getPredictions) as Guess[] | undefined;

  const days = useMemo(buildDays, []);
  const dueKey = sastDayKey(Date.parse(`${config.dueDate}T00:00:00+02:00`));

  const byDay = useMemo(() => {
    const map = new Map<string, Guess[]>();
    for (const g of predictions ?? []) {
      const key = sastDayKey(g.guessedAt);
      const list = map.get(key);
      if (list) list.push(g);
      else map.set(key, [g]);
    }
    return map;
  }, [predictions]);

  const [selected, setSelected] = useState<string | null>(null);

  const count = predictions?.length ?? 0;

  // On first load, scroll the timeline so the due date (where guesses cluster)
  // is in view rather than starting way back on 1 Aug.
  const scrollRef = useRef<HTMLDivElement>(null);
  const hasScrolled = useRef(false);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || hasScrolled.current || count === 0) return;
    const dueIndex = days.findIndex((d) => d.key === dueKey);
    if (dueIndex < 0) return;
    const overflow = el.scrollWidth - el.clientWidth;
    el.scrollLeft = (dueIndex / (days.length - 1)) * overflow;
    hasScrolled.current = true;
  }, [count, days, dueKey]);

  const selectedGuesses = selected
    ? [...(byDay.get(selected) ?? [])].sort((a, b) => a.guessedAt - b.guessedAt)
    : [];

  return (
    <Card>
      <div className="mb-1 flex items-baseline justify-between">
        <h2 className="text-xl font-extrabold text-slate-800">The guesses so far</h2>
        {predictions && (
          <span className="text-sm font-bold text-baby-600">
            {count} {count === 1 ? "guess" : "guesses"}
          </span>
        )}
      </div>
      <p className="mb-4 text-sm text-slate-500">
        Tap a day to see who guessed it. Updates live. <span aria-hidden>💙</span>
      </p>

      {predictions === undefined ? (
        <p className="py-8 text-center text-slate-400">Loading the board…</p>
      ) : count === 0 ? (
        <p className="py-8 text-center text-slate-500">
          No guesses yet — be the first! <span aria-hidden>🎉</span>
        </p>
      ) : (
        <>
          <div ref={scrollRef} className="overflow-x-auto pb-2">
            <div className="flex min-w-max items-end gap-[3px] border-b-2 border-baby-100 px-1">
              {days.map(({ key, ms }) => {
                const guesses = byDay.get(key);
                const n = guesses?.length ?? 0;
                const isDue = key === dueKey;
                const isSelected = key === selected;
                const isFirstOfMonth = key.endsWith("-01");
                return (
                  <div key={key} className="flex flex-col items-center">
                    {/* Month label on the 1st of each month */}
                    <span className="mb-1 h-3 text-[10px] font-bold uppercase text-slate-400">
                      {isFirstOfMonth ? formatSastDate(ms).split(" ")[2] : ""}
                    </span>
                    <button
                      type="button"
                      disabled={n === 0}
                      onClick={() => setSelected(isSelected ? null : key)}
                      aria-label={`${formatSastDate(ms)}: ${n} ${n === 1 ? "guess" : "guesses"}`}
                      className={`flex w-3 flex-col-reverse items-center gap-[2px] rounded-t ${
                        n === 0 ? "cursor-default" : "cursor-pointer"
                      }`}
                    >
                      {Array.from({ length: Math.min(n, 6) }).map((_, i) => (
                        <span
                          key={i}
                          className={`h-2 w-2 rounded-full ${
                            isSelected ? "bg-baby-600" : "bg-baby-400"
                          }`}
                        />
                      ))}
                      {n > 6 && (
                        <span className="text-[8px] font-bold text-baby-600">+{n - 6}</span>
                      )}
                      {/* Baseline tick — highlight the due date */}
                      <span
                        className={`h-2 w-[3px] rounded-full ${
                          isDue ? "bg-pink-400" : "bg-baby-200"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-slate-400">
            <span className="inline-block h-2 w-[3px] translate-y-[1px] rounded-full bg-pink-400" />{" "}
            = due date (9 Sep)
          </p>

          {selected && (
            <div className="mt-4 rounded-2xl bg-baby-50 p-4">
              <p className="mb-2 text-sm font-extrabold text-slate-700">
                {formatSastDate(Date.parse(`${selected}T00:00:00+02:00`))}
              </p>
              <ul className="flex flex-col gap-1">
                {selectedGuesses.map((g) => (
                  <li key={g.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-slate-700">{g.name}</span>
                    <span className="tabular-nums text-slate-500">
                      {formatSast(g.guessedAt).split(", ")[1]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
