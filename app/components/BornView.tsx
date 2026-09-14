"use client";

import { useEffect } from "react";
import type { BirthInfo } from "@/src/config";
import { burstConfetti } from "../lib/confetti";
import { BirthStats } from "./BirthStats";
import { Leaderboard } from "./Leaderboard";

// Everyone who visits after the birth gets confetti, once per device for this
// birth (guarded by localStorage so a refresh doesn't re-spray every time).
function useConfettiOnce(key: string) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const flag = `babydoyle-confetti-${key}`;
    if (window.localStorage.getItem(flag)) return;
    window.localStorage.setItem(flag, "1");
    void burstConfetti(1200);
  }, [key]);
}

export function BornView({ birth, viewerToken }: { birth: BirthInfo; viewerToken: string }) {
  useConfettiOnce(String(birth.actualBirthAt));

  return (
    <div className="flex flex-col gap-6">
      <BirthStats birth={birth} />
      <Leaderboard actualBirthAt={birth.actualBirthAt} viewerToken={viewerToken} />
    </div>
  );
}
