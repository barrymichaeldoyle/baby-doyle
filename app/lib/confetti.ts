// A celebratory confetti burst, shared by "you submitted a guess" and the
// born-day reveal. Everyone gets confetti, win or lose. canvas-confetti is
// imported lazily so it never lands in the initial bundle, and we skip it for
// users who prefer reduced motion.

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
}

const COLORS = ["#93c5fd", "#3b82f6", "#f9a8d4", "#ffffff"];

/** Fire confetti from both bottom corners for `durationMs`. No-op off-screen or with reduced motion. */
export async function burstConfetti(durationMs = 1200): Promise<void> {
  if (typeof window === "undefined" || prefersReducedMotion()) return;
  const { default: confetti } = await import("canvas-confetti");
  const end = Date.now() + durationMs;
  (function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0 }, colors: COLORS });
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1 }, colors: COLORS });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}
