"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { config } from "@/src/config";
import { burstConfetti } from "../lib/confetti";
import { formatSast, sastInputToUtcMs, utcMsToInputs } from "../lib/time";

// Card wrapper shared with the confirmation view.
function Card({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-3xl bg-white/90 p-6 shadow-sm ring-1 ring-baby-100">
      {children}
    </section>
  );
}

const inputClass =
  "w-full rounded-2xl border border-baby-200 bg-white px-4 py-3 text-base text-slate-800 shadow-sm outline-none focus:border-baby-400 focus:ring-2 focus:ring-baby-200";
const labelClass = "block text-sm font-bold text-slate-700";

/** Pull a readable message out of a Convex mutation error. */
function humanizeError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  // Convex wraps thrown errors; grab the text after the last "Error: ".
  const match = raw.match(/Error:\s*([^\n]+)/);
  return (match ? match[1] : raw).trim();
}

export function PredictionForm() {
  const submit = useMutation(api.predictions.submitPrediction);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  // Default to the due date at noon so the inputs aren't blank. It's just a
  // starting point; the "≈ days to go" nudge encourages guessing around it.
  const [date, setDate] = useState(config.dueDate);
  const [time, setTime] = useState("12:00");

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{
    name: string;
    guessedAt: number;
  } | null>(null);

  // Load-existing-guess flow.
  const [lookupEmail, setLookupEmail] = useState<string | null>(null);
  const [lookupTouched, setLookupTouched] = useState(false);
  const existing = useQuery(
    api.predictions.getMyPrediction,
    lookupEmail ? { email: lookupEmail } : "skip",
  );

  useEffect(() => {
    if (existing) {
      setName(existing.name);
      const inputs = utcMsToInputs(existing.guessedAt);
      setDate(inputs.date);
      setTime(inputs.time);
    }
  }, [existing]);

  // Move focus to the confirmation when it appears, so keyboard and screen
  // reader users land on the result instead of a detached page.
  const confirmRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (confirmed) confirmRef.current?.focus();
  }, [confirmed]);

  function loadMyGuess() {
    const clean = email.trim().toLowerCase();
    if (!clean) return;
    setLookupTouched(true);
    setLookupEmail(clean);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    if (!cleanName) return setError("Please enter your name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setError("Please enter a valid email address.");
    if (!date || !time) return setError("Please pick both a date and a time.");

    const guessedAt = sastInputToUtcMs(date, time);
    if (!Number.isFinite(guessedAt))
      return setError("That date and time didn't look right. Give it another go.");

    setSubmitting(true);
    try {
      await submit({ name: cleanName, email: email.trim(), guessedAt });
      setConfirmed({ name: cleanName, guessedAt });
      void burstConfetti(800); // celebrate every guess, not just the winners
    } catch (err) {
      setError(humanizeError(err));
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmed) {
    return (
      <Card>
        <div className="flex flex-col items-center gap-3 text-center" aria-live="polite">
          <div className="text-5xl" aria-hidden>
            🎉
          </div>
          <p
            ref={confirmRef}
            tabIndex={-1}
            className="text-xl font-extrabold text-slate-800 outline-none"
          >
            Thanks {confirmed.name}!
          </p>
          <p className="text-slate-600">Your guess:</p>
          <p className="rounded-2xl bg-baby-50 px-4 py-2 text-lg font-bold text-baby-600">
            {formatSast(confirmed.guessedAt)}
          </p>
          <button
            type="button"
            onClick={() => setConfirmed(null)}
            className="mt-2 min-h-12 rounded-full px-6 py-3 text-base font-bold text-baby-600 underline underline-offset-4"
          >
            Edit my guess
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="mb-1 text-xl font-extrabold text-slate-800">Make your guess</h2>
      <p className="mb-5 text-sm text-slate-500">
        When do you think he&apos;ll arrive? Pick a day and time.
      </p>

      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <div>
          <label htmlFor="name" className={labelClass}>
            Your name
          </label>
          <input
            id="name"
            type="text"
            value={name}
            maxLength={100}
            autoComplete="name"
            onChange={(e) => setName(e.target.value)}
            className={`mt-1 ${inputClass}`}
            placeholder="e.g. Aunt Sue"
          />
        </div>

        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="email"
              type="email"
              inputMode="email"
              value={email}
              maxLength={254}
              autoComplete="email"
              onChange={(e) => {
                setEmail(e.target.value);
                setLookupTouched(false);
              }}
              className={inputClass}
              placeholder="you@email.com"
            />
            <button
              type="button"
              onClick={loadMyGuess}
              className="min-h-12 shrink-0 rounded-2xl bg-baby-100 px-4 text-sm font-bold text-baby-600"
            >
              Load my guess
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            We&apos;ll only use your email to send you the birth announcement.
          </p>
          {lookupTouched && existing === null && (
            <p className="mt-1 text-xs font-semibold text-slate-500" aria-live="polite">
              No guess saved for that email yet. Fill in the form below.
            </p>
          )}
          {existing && (
            <p className="mt-1 text-xs font-semibold text-baby-600" aria-live="polite">
              Found your guess! Change it below and save again.
            </p>
          )}
        </div>

        <div className="flex gap-3">
          <div className="flex-1">
            <label htmlFor="date" className={labelClass}>
              Date
            </label>
            <input
              id="date"
              type="date"
              value={date}
              min="2026-08-01"
              max="2026-10-31"
              onChange={(e) => setDate(e.target.value)}
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <div className="flex-1">
            <label htmlFor="time" className={labelClass}>
              Time
            </label>
            <input
              id="time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className={`mt-1 ${inputClass}`}
            />
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-14 rounded-full bg-baby-500 px-6 py-4 text-lg font-extrabold text-white shadow-md transition-colors hover:bg-baby-600 disabled:opacity-60"
        >
          {submitting ? "Saving…" : "Submit my guess 💙"}
        </button>
      </form>
    </Card>
  );
}
