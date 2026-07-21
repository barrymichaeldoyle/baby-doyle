import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { type EmailKind, formatSast, guessEmail, predictionUrl } from "@/convex/emailTemplate";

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
      </div>
    </main>
  );
}
