"use client";

import { useEffect, useState } from "react";
import { sastDayKey } from "../lib/time";

/** Whole SAST calendar days from today until the due date (negative if overdue). */
function daysToGo(dueDate: string, now: number): number {
  const dueMidnight = Date.parse(`${dueDate}T00:00:00+02:00`);
  const todayMidnight = Date.parse(`${sastDayKey(now)}T00:00:00+02:00`);
  return Math.round((dueMidnight - todayMidnight) / 86_400_000);
}

export function Countdown({ dueDate }: { dueDate: string }) {
  // Start null so SSR/first paint match; fill in after mount to avoid a
  // hydration mismatch. Days only change at SAST midnight, so an hourly tick
  // is plenty.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 60 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const days = now === null ? null : daysToGo(dueDate, now);

  let big: React.ReactNode;
  if (days === null) {
    big = <span className="opacity-0">0 days to go</span>;
  } else if (days > 0) {
    big = (
      <>
        <span className="text-2xl font-bold text-baby-400" aria-hidden>
          ≈
        </span>
        <span className="text-3xl font-extrabold tabular-nums text-baby-600">{days}</span>
        <span className="text-lg font-bold text-slate-600">
          {days === 1 ? "day to go" : "days to go"}
        </span>
      </>
    );
  } else if (days === 0) {
    big = <span className="text-2xl font-extrabold text-baby-600">Due today! 🤰</span>;
  } else {
    const overdue = Math.abs(days);
    big = (
      <>
        <span className="text-3xl font-extrabold tabular-nums text-baby-600">{overdue}</span>
        <span className="text-lg font-bold text-slate-600">
          {overdue === 1 ? "day overdue" : "days overdue"}
        </span>
      </>
    );
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-baseline gap-2 rounded-2xl bg-white/80 px-6 py-3 shadow-sm ring-1 ring-baby-200">
        {big}
      </div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        Due 9 September 2026
      </p>
    </div>
  );
}
