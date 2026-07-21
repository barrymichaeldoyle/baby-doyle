"use client";

import { useEffect, useState } from "react";
import { PredictionForm } from "./PredictionForm";
import { PredictionsBoard } from "./PredictionsBoard";

function LockedBanner() {
  return (
    <section className="rounded-3xl bg-baby-100 p-6 text-center shadow-sm ring-1 ring-baby-200">
      <div className="text-4xl" aria-hidden>
        🔒
      </div>
      <h2 className="mt-2 text-xl font-extrabold text-slate-800">Guesses are locked!</h2>
      <p className="mt-1 text-slate-600">
        That&apos;s all the guesses in. Now we wait! <span aria-hidden>👶💙</span>
      </p>
    </section>
  );
}

/**
 * Decides open vs locked live on the client so the transition is always
 * accurate (and never baked into a static render). Born is handled upstream
 * because it's a deploy-time config flag.
 */
export function PredictionApp({
  lockTime,
  initiallyLocked,
  initialToken,
}: {
  lockTime: number;
  initiallyLocked: boolean;
  initialToken: string;
}) {
  const [locked, setLocked] = useState(initiallyLocked);

  useEffect(() => {
    const check = () => {
      if (Date.now() > lockTime) setLocked(true);
    };
    check();
    if (locked) return;
    const id = setInterval(check, 1000);
    return () => clearInterval(id);
  }, [lockTime, locked]);

  return (
    <div className="flex flex-col gap-6">
      {locked ? <LockedBanner /> : <PredictionForm initialToken={initialToken} />}
      <PredictionsBoard />
    </div>
  );
}
