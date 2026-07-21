"use client";

// Route-level error boundary. Keeps a broken render from showing a blank page.
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="text-5xl" aria-hidden>
        🍼
      </div>
      <h1 className="text-2xl font-extrabold text-slate-800">Something went wrong</h1>
      <p className="text-slate-600">That&apos;s on us, not you. Give it another try.</p>
      <button
        type="button"
        onClick={reset}
        className="min-h-12 rounded-full bg-baby-600 px-6 py-3 text-base font-bold text-white shadow-md hover:bg-baby-700"
      >
        Try again
      </button>
    </main>
  );
}
