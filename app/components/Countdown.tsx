"use client";

import { useEffect, useState } from "react";
import { countdownParts, dueDateToUtcMs } from "../lib/time";

function Unit({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex min-w-16 flex-col items-center rounded-2xl bg-white/80 px-3 py-2 shadow-sm ring-1 ring-baby-200">
      <span className="text-3xl font-extrabold tabular-nums text-baby-600">
        {String(value).padStart(2, "0")}
      </span>
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
    </div>
  );
}

export function Countdown({ dueDate }: { dueDate: string }) {
  const target = dueDateToUtcMs(dueDate);
  // Start from null to keep server and client markup identical until mount.
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const c = countdownParts(target, now ?? target);

  if (now !== null && c.passed) {
    return <p className="text-center text-lg font-semibold text-baby-600">Any day now! 🤰💙</p>;
  }

  return (
    <div>
      <p className="mb-2 text-center text-sm font-semibold uppercase tracking-wide text-slate-500">
        Due 9 September 2026 — counting down
      </p>
      <div
        className="flex items-center justify-center gap-2"
        // Hide the ticking values from the a11y tree; the label above conveys intent.
        aria-hidden={now === null}
      >
        <Unit value={c.days} label="days" />
        <Unit value={c.hours} label="hrs" />
        <Unit value={c.minutes} label="min" />
        <Unit value={c.seconds} label="sec" />
      </div>
    </div>
  );
}
