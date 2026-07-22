"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { config, GUESS_MAX_DATE, GUESS_MIN_DATE } from "@/src/config";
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
  "min-w-0 max-w-full w-full rounded-2xl border border-baby-200 bg-white px-4 py-3 text-base text-slate-800 shadow-sm outline-none focus:border-baby-400 focus:ring-2 focus:ring-baby-200";
const labelClass = "block text-sm font-bold text-slate-700";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REQUIRED_ERROR = "Please enter your name.";

/** Pull a readable message out of a Convex mutation error. */
function humanizeError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  const match = raw.match(/Error:\s*([^\n]+)/);
  return (match ? match[1] : raw).trim();
}

export function PredictionForm({ initialToken = "" }: { initialToken?: string }) {
  const submit = useMutation(api.predictions.submitPrediction);

  // Two steps: enter email, then fill in the details. Entering email first lets
  // us quietly preload a returning guest's name and guess.
  const [step, setStep] = useState<"email" | "details">("email");

  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  // Default the guess to the due date at noon so the inputs aren't blank.
  const [date, setDate] = useState(config.dueDate);
  const [time, setTime] = useState("12:00");

  const [foundExisting, setFoundExisting] = useState(false);
  // Set when we gave up waiting for the backend (slow/blocked connection) and
  // let the guest through anyway, so we can show a gentle heads-up.
  const [connectionSlow, setConnectionSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{ name: string; guessedAt: number } | null>(null);

  // Email lookup drives step 1 -> step 2.
  const [lookupEmail, setLookupEmail] = useState<string | null>(null);
  const [looking, setLooking] = useState(false);
  const existing = useQuery(
    api.predictions.getMyPrediction,
    lookupEmail ? { email: lookupEmail } : "skip",
  );

  // A `?t=<token>` link from the confirmation email resolves to a guest's guess,
  // so we can drop them straight into their prefilled details (no email in URL).
  const [resolvingToken, setResolvingToken] = useState(Boolean(initialToken));
  const tokenResult = useQuery(
    api.predictions.getByToken,
    initialToken ? { token: initialToken } : "skip",
  );
  const tokenApplied = useRef(false);
  useEffect(() => {
    if (!initialToken || tokenApplied.current || tokenResult === undefined) return;
    tokenApplied.current = true;
    if (tokenResult) {
      setEmail(tokenResult.email);
      setName(tokenResult.name);
      const inputs = utcMsToInputs(tokenResult.guessedAt);
      setDate(inputs.date);
      setTime(inputs.time);
      setFoundExisting(true);
      setStep("details");
    }
    // An unknown/expired token just leaves the guest on the normal email step.
    setResolvingToken(false);
  }, [initialToken, tokenResult]);

  // Once the lookup resolves, advance to the details step (prefilled if known).
  useEffect(() => {
    if (!looking || existing === undefined) return;
    if (existing) {
      setName(existing.name);
      const inputs = utcMsToInputs(existing.guessedAt);
      setDate(inputs.date);
      setTime(inputs.time);
      setFoundExisting(true);
    } else {
      setFoundExisting(false);
    }
    setLooking(false);
    setStep("details");
  }, [looking, existing]);

  // Escape hatch: the lookup runs over Convex's WebSocket. On a slow or blocked
  // connection (some ISPs/proxies interfere with WebSockets) the query can hang
  // forever, which would trap the guest on "Checking…" with no way forward. If
  // it hasn't resolved in a few seconds, give up and let them through as a new
  // guest. Submitting upserts by email, so a returning guest simply re-enters
  // their guess and nothing is lost.
  useEffect(() => {
    if (!looking) return;
    const id = setTimeout(() => {
      setFoundExisting(false);
      setConnectionSlow(true);
      setLooking(false);
      setStep("details");
    }, 7000);
    return () => clearTimeout(id);
  }, [looking]);

  // Focus management: land on the new step / the confirmation.
  const detailsRef = useRef<HTMLDivElement>(null);
  const confirmRef = useRef<HTMLParagraphElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (step === "details") detailsRef.current?.focus();
  }, [step]);
  useEffect(() => {
    if (confirmed) confirmRef.current?.focus();
  }, [confirmed]);

  function onContinue(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setConnectionSlow(false);
    const clean = email.trim().toLowerCase();
    if (!clean) return setError("Please enter your email.");
    if (!EMAIL_RE.test(clean)) return setError("Please enter a valid email address.");
    setEmail(clean);
    setLookupEmail(clean);
    setLooking(true);
  }

  function editEmail(next: string) {
    setEmail(next);
    // Changing the email discards a preloaded guess so it can't linger.
    if (foundExisting) {
      setFoundExisting(false);
      setName("");
      setDate(config.dueDate);
      setTime("12:00");
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    if (!cleanName) {
      setError(NAME_REQUIRED_ERROR);
      nameRef.current?.focus();
      nameRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!date || !time) return setError("Please pick both a date and a time.");

    const guessedAt = sastInputToUtcMs(date, time);
    if (!Number.isFinite(guessedAt))
      return setError("That date and time didn't look right. Give it another go.");

    setSubmitting(true);
    try {
      // Race the mutation against a timeout so a dropped WebSocket can't leave
      // the guest stuck on "Saving…" indefinitely. Convex queues and retries
      // the mutation, and the save is an idempotent upsert by email, so a retry
      // after a real timeout is safe.
      await Promise.race([
        submit({ name: cleanName, email, guessedAt }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("__timeout__")), 12000),
        ),
      ]);
      setConfirmed({ name: cleanName, guessedAt });
      void burstConfetti(800); // celebrate every guess, not just the winners
    } catch (err) {
      setError(
        err instanceof Error && err.message === "__timeout__"
          ? "We couldn't reach the server. Check your connection and tap Submit again."
          : humanizeError(err),
      );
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

  if (resolvingToken) {
    return (
      <Card>
        <p className="py-8 text-center text-slate-500">Loading your guess…</p>
      </Card>
    );
  }

  return (
    <Card>
      <h2 className="mb-1 text-xl font-extrabold text-slate-800">Make your guess</h2>

      {step === "email" ? (
        <>
          <p className="mb-5 text-sm text-slate-500">
            First, pop in your email.
            <br />
            If you&apos;ve guessed before, we&apos;ll load it for you.
          </p>
          <form onSubmit={onContinue} className="flex flex-col gap-4">
            <div>
              <label htmlFor="email" className={labelClass}>
                Email
              </label>
              <input
                id="email"
                type="email"
                inputMode="email"
                value={email}
                maxLength={254}
                autoComplete="email"
                disabled={looking}
                onChange={(e) => editEmail(e.target.value)}
                className={`mt-1 ${inputClass}`}
                placeholder="you@email.com"
              />
              <p className="mt-1 text-xs text-slate-500">
                We&apos;ll only email you as a quick confirmation and to send you the birth
                announcement.
              </p>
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
              disabled={looking}
              className="min-h-14 rounded-full bg-baby-600 px-6 py-4 text-lg font-extrabold text-white shadow-md transition-colors hover:bg-baby-700 disabled:opacity-60"
            >
              {looking ? "Checking…" : "Continue"}
            </button>
          </form>
        </>
      ) : (
        <>
          <div ref={detailsRef} tabIndex={-1} className="outline-none">
            {/* Email on its own line so long addresses never truncate on
                narrow phones (iPhone SE). */}
            <div className="mb-4 rounded-2xl bg-baby-50 px-4 py-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-slate-600">Guessing as</span>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("email");
                  }}
                  className="min-h-10 shrink-0 text-sm font-bold text-baby-600 underline underline-offset-2"
                >
                  Change
                </button>
              </div>
              <p className="mt-0.5 break-all text-sm font-bold text-slate-800">{email}</p>
            </div>
            {foundExisting && (
              <p
                className="mb-4 rounded-2xl bg-baby-50 px-4 py-2 text-sm font-semibold text-baby-600"
                aria-live="polite"
              >
                Welcome back! We loaded your guess. Change it below and save again{" "}
                <span aria-hidden>💙</span>
              </p>
            )}
            {connectionSlow && (
              <p
                className="mb-4 rounded-2xl bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-700"
                aria-live="polite"
              >
                Your connection seems slow, so we skipped checking for a previous guess. You can
                still enter one below <span aria-hidden>💙</span>
              </p>
            )}
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <div>
              <label htmlFor="name" className={labelClass}>
                Your name
              </label>
              <input
                ref={nameRef}
                id="name"
                type="text"
                value={name}
                maxLength={100}
                autoComplete="name"
                aria-invalid={error === NAME_REQUIRED_ERROR}
                aria-describedby={error === NAME_REQUIRED_ERROR ? "prediction-error" : undefined}
                onChange={(e) => {
                  const nextName = e.target.value;
                  setName(nextName);
                  if (error === NAME_REQUIRED_ERROR && nextName.trim()) setError(null);
                }}
                className={`mt-1 ${inputClass} ${
                  error === NAME_REQUIRED_ERROR
                    ? "border-rose-400 bg-rose-50/50 focus:border-rose-500 focus:ring-rose-200"
                    : ""
                }`}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
              <div className="min-w-0">
                <label htmlFor="date" className={labelClass}>
                  Date
                </label>
                <input
                  id="date"
                  type="date"
                  value={date}
                  min={GUESS_MIN_DATE}
                  max={GUESS_MAX_DATE}
                  onChange={(e) => setDate(e.target.value)}
                  className={`mt-1 block appearance-none ${inputClass}`}
                  style={{ WebkitAppearance: "none" }}
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="time" className={labelClass}>
                  Time
                </label>
                <input
                  id="time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className={`mt-1 block appearance-none ${inputClass}`}
                  style={{ WebkitAppearance: "none" }}
                />
              </div>
            </div>

            {error && (
              <p
                id="prediction-error"
                role="alert"
                className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-600"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="min-h-14 rounded-full bg-baby-600 px-6 py-4 text-lg font-extrabold text-white shadow-md transition-colors hover:bg-baby-700 disabled:opacity-60"
            >
              {submitting ? "Saving…" : foundExisting ? "Update my guess" : "Submit my guess"}
            </button>
          </form>
        </>
      )}
    </Card>
  );
}
