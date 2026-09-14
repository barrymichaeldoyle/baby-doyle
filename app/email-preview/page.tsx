import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  birthEmail,
  type EmailKind,
  formatSast,
  guessEmail,
  predictionUrl,
} from "@/convex/emailTemplate";

export const metadata: Metadata = {
  title: "Guess email preview",
  robots: { index: false, follow: false },
};

const SAMPLE_NAME = "Barry Doyle";
const SAMPLE_GUESS = formatSast(Date.UTC(2026, 8, 9, 10, 30));
const SAMPLE_PREVIOUS = formatSast(Date.UTC(2026, 8, 5, 12, 0));
const SAMPLE_UPDATE_URL = predictionUrl("http://localhost:3000", "sample-token-1234");
const SAMPLE_PHOTO_URL = "http://localhost:3000/caitlyn.jpg";

const VARIANTS: { kind: EmailKind; label: string; previousGuess?: string }[] = [
  { kind: "welcome", label: "Welcome (first guess)" },
  { kind: "update", label: "Update (changed guess)", previousGuess: SAMPLE_PREVIOUS },
];

// Deliberately points at the real (not-yet-uploaded) path: /owen.jpg 404s
// locally too, so this preview shows exactly the fallback guests will see
// until the real photo is added to /public.
const SAMPLE_BIRTH_PHOTO_URL = "http://localhost:3000/owen.jpg";
const SAMPLE_LEADERBOARD_URL = predictionUrl("http://localhost:3000", "sample-token-1234");
const SAMPLE_BORN_AT = Date.UTC(2026, 8, 13, 16, 52); // 18:52 SAST

const BIRTH_VARIANTS: {
  label: string;
  rank: number;
  totalGuesses: number;
  isWinner: boolean;
  diffMs: number;
}[] = [
  {
    label: "Birth announcement (winning guess)",
    rank: 1,
    totalGuesses: 23,
    isWinner: true,
    diffMs: 5 * 60_000,
  },
  {
    label: "Birth announcement (didn't win)",
    rank: 3,
    totalGuesses: 23,
    isWinner: false,
    diffMs: 13 * 60 * 60_000 + 47 * 60_000,
  },
];

export default function EmailPreviewPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  return (
    <main className="min-h-dvh bg-slate-100 px-4 py-8 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-3xl space-y-10">
        <header>
          <p className="text-sm font-bold uppercase tracking-wide text-blue-600">
            Development only
          </p>
          <h1 className="mt-1 text-3xl font-extrabold">Guess email preview</h1>
          <p className="mt-2 text-slate-600">
            The exact HTML sent through Resend, rendered with sample guest details.
          </p>
        </header>

        {VARIANTS.map((variant) => {
          const { subject, html, text } = guessEmail({
            kind: variant.kind,
            name: SAMPLE_NAME,
            guess: SAMPLE_GUESS,
            previousGuess: variant.previousGuess,
            updateUrl: SAMPLE_UPDATE_URL,
            photoUrl: SAMPLE_PHOTO_URL,
          });

          return (
            <div key={variant.kind} className="space-y-6">
              <h2 className="text-2xl font-extrabold">{variant.label}</h2>

              <section className="rounded-2xl bg-white p-5 shadow-sm">
                <dl className="grid gap-3 text-sm sm:grid-cols-[6rem_1fr]">
                  <dt className="font-bold text-slate-500">From</dt>
                  <dd>Barry &amp; Caitlyn &lt;barry@barrymichaeldoyle.com&gt;</dd>
                  <dt className="font-bold text-slate-500">Subject</dt>
                  <dd>{subject}</dd>
                </dl>
              </section>

              <section>
                <h3 className="mb-2 text-lg font-extrabold">HTML version</h3>
                <iframe
                  className="h-[620px] w-full rounded-2xl border border-slate-200 bg-white shadow-sm"
                  sandbox=""
                  srcDoc={html}
                  title={`Rendered ${variant.kind} email`}
                />
              </section>

              <section>
                <h3 className="mb-2 text-lg font-extrabold">Plain-text fallback</h3>
                <pre className="whitespace-pre-wrap rounded-2xl bg-white p-5 font-sans text-sm leading-6 shadow-sm">
                  {text}
                </pre>
              </section>
            </div>
          );
        })}

        <header className="border-t border-slate-200 pt-10">
          <h1 className="text-3xl font-extrabold">Birth announcement preview</h1>
          <p className="mt-2 text-slate-600">
            Sent once, after the birth is announced. Tells each guest where they placed. The
            photo below points at <code>/owen.jpg</code>, which isn&apos;t uploaded yet, so this is
            exactly how it&apos;ll degrade for guests until it is.
          </p>
        </header>

        {BIRTH_VARIANTS.map((variant) => {
          const { subject, html, text } = birthEmail({
            name: SAMPLE_NAME,
            babyName: "Owen Thomas Doyle",
            bornAt: SAMPLE_BORN_AT,
            weightKg: 3.365,
            lengthCm: 54,
            headCm: 36,
            guessedAt: SAMPLE_BORN_AT - variant.diffMs,
            diffMs: variant.diffMs,
            rank: variant.rank,
            totalGuesses: variant.totalGuesses,
            isWinner: variant.isWinner,
            leaderboardUrl: SAMPLE_LEADERBOARD_URL,
            photoUrl: SAMPLE_BIRTH_PHOTO_URL,
          });

          return (
            <div key={variant.label} className="space-y-6">
              <h2 className="text-2xl font-extrabold">{variant.label}</h2>

              <section className="rounded-2xl bg-white p-5 shadow-sm">
                <dl className="grid gap-3 text-sm sm:grid-cols-[6rem_1fr]">
                  <dt className="font-bold text-slate-500">From</dt>
                  <dd>Barry &amp; Caitlyn &lt;barry@barrymichaeldoyle.com&gt;</dd>
                  <dt className="font-bold text-slate-500">Subject</dt>
                  <dd>{subject}</dd>
                </dl>
              </section>

              <section>
                <h3 className="mb-2 text-lg font-extrabold">HTML version</h3>
                <iframe
                  className="h-[620px] w-full rounded-2xl border border-slate-200 bg-white shadow-sm"
                  sandbox=""
                  srcDoc={html}
                  title={`Rendered ${variant.label} email`}
                />
              </section>

              <section>
                <h3 className="mb-2 text-lg font-extrabold">Plain-text fallback</h3>
                <pre className="whitespace-pre-wrap rounded-2xl bg-white p-5 font-sans text-sm leading-6 shadow-sm">
                  {text}
                </pre>
              </section>
            </div>
          );
        })}
      </div>
    </main>
  );
}
