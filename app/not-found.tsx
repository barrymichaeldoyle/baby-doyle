import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="text-5xl" aria-hidden>
        👶
      </div>
      <h1 className="text-2xl font-extrabold text-slate-800">Page not found</h1>
      <p className="text-slate-600">This page doesn&apos;t exist. Let&apos;s get you back.</p>
      <Link
        href="/"
        className="min-h-12 rounded-full bg-baby-500 px-6 py-3 text-base font-bold text-white shadow-md hover:bg-baby-600"
      >
        Back to Baby Doyle
      </Link>
    </main>
  );
}
