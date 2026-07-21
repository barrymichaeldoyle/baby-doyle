"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import type { ReactNode } from "react";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const convex = convexUrl ? new ConvexReactClient(convexUrl) : null;

export function Providers({ children }: { children: ReactNode }) {
  if (!convex) {
    return <SetupNotice />;
  }
  return <ConvexProvider client={convex}>{children}</ConvexProvider>;
}

function SetupNotice() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <div className="text-5xl">🍼</div>
      <h1 className="text-2xl font-bold text-slate-800">Almost there!</h1>
      <p className="text-slate-600">
        Set{" "}
        <code className="rounded bg-white px-1.5 py-0.5 font-mono text-sm">
          NEXT_PUBLIC_CONVEX_URL
        </code>{" "}
        to connect the app to Convex.
      </p>
      <p className="text-sm text-slate-500">
        Run <code className="rounded bg-white px-1.5 py-0.5 font-mono">npx convex dev</code> to
        generate it. That writes the URL into <code className="font-mono">.env.local</code> for you.
        See <code className="font-mono">docs/HANDOVER.md</code>.
      </p>
    </div>
  );
}
