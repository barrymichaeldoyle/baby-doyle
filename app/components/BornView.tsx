"use client";

import { useEffect } from "react";
import confetti from "canvas-confetti";
import type { BirthInfo } from "@/src/config";
import { Leaderboard } from "./Leaderboard";

// Fire a celebratory burst once per device for this birth (guarded by
// localStorage so a refresh doesn't re-spray every time).
function useConfettiOnce(key: string) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const flag = `babydoyle-confetti-${key}`;
    if (window.localStorage.getItem(flag)) return;
    window.localStorage.setItem(flag, "1");

    const end = Date.now() + 1200;
    const colors = ["#93c5fd", "#3b82f6", "#f9a8d4", "#ffffff"];
    (function frame() {
      confetti({
        particleCount: 4,
        angle: 60,
        spread: 60,
        origin: { x: 0 },
        colors,
      });
      confetti({
        particleCount: 4,
        angle: 120,
        spread: 60,
        origin: { x: 1 },
        colors,
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  }, [key]);
}

export function BornView({ birth }: { birth: BirthInfo }) {
  useConfettiOnce(String(birth.actualBirthAt));

  return (
    <div className="flex flex-col gap-6">
      <Leaderboard actualBirthAt={birth.actualBirthAt} />
    </div>
  );
}
