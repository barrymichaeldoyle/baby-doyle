"use client";

import { useEffect, useRef, useState } from "react";
import { config } from "@/src/config";

function DetailRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be unavailable (e.g. insecure context); ignore.
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 border-t border-baby-100 py-2.5 first:border-t-0">
      <div className="min-w-0">
        <dt className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</dt>
        <dd className="truncate font-bold text-slate-800">{value}</dd>
      </div>
      <button
        type="button"
        onClick={copy}
        className="min-h-9 shrink-0 rounded-full bg-baby-100 px-3 text-xs font-bold text-baby-600"
        aria-label={`Copy ${label}`}
      >
        {copied ? "Copied!" : "Copy"}
      </button>
    </div>
  );
}

export function Donate() {
  const donate = config.donate;
  const ref = useRef<HTMLDialogElement>(null);

  // Lock body scroll while the modal is open; restore on any close (Esc,
  // backdrop, button). Also auto-open via a share link like `/?donate`.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const restore = () => {
      document.body.style.overflow = "";
    };
    el.addEventListener("close", restore);
    if (new URLSearchParams(window.location.search).has("donate")) {
      document.body.style.overflow = "hidden";
      el.showModal();
    }
    return () => {
      el.removeEventListener("close", restore);
      restore();
    };
  }, []);

  if (!donate) return null;

  function openModal() {
    if (!ref.current) return;
    document.body.style.overflow = "hidden";
    ref.current.showModal();
  }

  // Close when the click lands on the backdrop (outside the dialog box).
  function onDialogClick(e: React.MouseEvent<HTMLDialogElement>) {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const inside =
      e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) el.close();
  }

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="min-h-10 rounded-full bg-white/70 px-4 py-2 text-sm font-bold text-baby-600 shadow-sm ring-1 ring-baby-200 transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-md hover:ring-baby-300"
      >
        <span aria-hidden>🎁</span> Spoil the baby
      </button>

      {/* Native <dialog> handles Esc + focus trap; onClick only adds
          backdrop-to-close, so the a11y rules below don't apply. */}
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions */}
      <dialog
        ref={ref}
        onClick={onDialogClick}
        className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-y-auto rounded-none p-0 text-left opacity-0 shadow-xl transition-all duration-200 transition-discrete backdrop:bg-slate-900/0 backdrop:transition-all backdrop:duration-200 open:opacity-100 open:backdrop:bg-slate-900/40 starting:open:opacity-0 sm:m-auto sm:h-fit sm:max-h-[85vh] sm:w-[calc(100%-2rem)] sm:max-w-md sm:rounded-3xl"
        aria-labelledby="donate-title"
      >
        <div className="flex min-h-full flex-col p-6 sm:min-h-0">
          <h2 id="donate-title" className="text-xl font-extrabold text-slate-800">
            Spoil the baby <span aria-hidden>🎁</span>
          </h2>
          <p className="mt-1 mb-4 text-sm text-slate-500">
            If you&apos;d like to send a little something,
            <br />
            here are our details for an EFT.
          </p>

          <dl className="rounded-2xl bg-baby-50 px-4 py-1">
            <DetailRow label="Account holder" value={donate.accountHolder} />
            <DetailRow label="Bank" value={donate.bank} />
            <DetailRow label="Account number" value={donate.accountNumber} />
            <DetailRow label="Branch code" value={donate.branchCode} />
            <DetailRow label="Account type" value={donate.accountType} />
            {donate.swift && (
              <DetailRow label="SWIFT / BIC (international only)" value={donate.swift} />
            )}
          </dl>

          <p className="mt-3 text-xs text-slate-500">
            Pop your name in the reference so we know who to thank <span aria-hidden>💙</span>
          </p>

          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="mt-auto min-h-12 w-full rounded-full bg-baby-500 px-6 py-3 text-base font-extrabold text-white shadow-md transition-colors hover:bg-baby-600 sm:mt-5"
          >
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
