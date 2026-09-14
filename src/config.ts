// ---------------------------------------------------------------------------
// Baby Doyle: single source of truth for the app "phase".
//
// Barry (a developer) edits this file and redeploys to move the app between
// phases. There is intentionally no admin UI.
//
//   phase = birth ? "born" : now > lockTime ? "locked" : "open"
//
// NOTE: `lockTime` is duplicated in `convex/constants.ts` (LOCK_TIME) because
// Convex functions run in their own runtime and must enforce the lock
// server-side. Keep the two values in sync.
// ---------------------------------------------------------------------------

export type BirthInfo = {
  /** Actual birth time, UTC milliseconds. */
  actualBirthAt: number;
  /** The big reveal: baby's name (a surprise until birth). */
  babyName: string;
  /** Static asset in /public, e.g. "/baby.jpg". */
  photoSrc: string;
  weightKg: number;
  lengthCm: number;
  headCm: number;
};

/** SA banking details for the footer "Donate" button. Set to null to hide it. */
export type DonateInfo = {
  accountHolder: string;
  bank: string;
  accountType: string;
  accountNumber: string;
  branchCode: string;
  /** Optional, only needed for international transfers. */
  swift?: string;
};

// Sanity window for a guessed date (SAST, YYYY-MM-DD). Bounds the date picker
// and the board's histogram. The server enforces the same window in
// convex/constants.ts (keep them in sync).
export const GUESS_MIN_DATE = "2026-08-01";
export const GUESS_MAX_DATE = "2026-09-20"; // the baby won't come later than this

export const config = {
  /** Due date (YYYY-MM-DD, interpreted in SAST). Drives the countdown. */
  dueDate: "2026-09-09",

  /** Predictions lock at 2026-08-19 23:59 SAST. Keep in sync with LOCK_TIME. */
  lockTime: 1787176740000, // 2026-08-19T21:59:00Z

  /** Caitlyn's photo shown pre-birth. Add the asset to /public. */
  heroPhotoSrc: "/caitlyn.jpg",

  /**
   * Fill this in once the baby arrives to flip the app into the "born" phase.
   * Example:
   *   birth: {
   *     actualBirthAt: Date.parse("2026-09-11T14:35:00+02:00"),
   *     babyName: "Theo",
   *     photoSrc: "/baby.jpg",
   *   },
   */
  birth: {
    actualBirthAt: Date.parse("2026-09-13T18:52:00+02:00"),
    babyName: "Owen Thomas Doyle",
    // Photo not added to /public yet — HeroPhoto falls back to an emoji
    // until this file exists.
    photoSrc: "/owen.jpg",
    weightKg: 3.365,
    lengthCm: 54,
    headCm: 36,
  } as BirthInfo,

  /** Optional "chip in" details shown via the footer Donate button. */
  donate: {
    accountHolder: "Barry Michael Doyle",
    bank: "Discovery Bank",
    accountType: "Current Account",
    accountNumber: "17801185519",
    branchCode: "679000",
    swift: "DISCZAJJXXX",
  } as DonateInfo | null,
};

export type Phase = "open" | "locked" | "born";

/**
 * Derive the current phase. The open/locked split is time-based, so for a live
 * value prefer computing it on the client (see PredictionApp); this helper is
 * handy for server-side rendering and tests.
 */
export function getPhase(now: number = Date.now()): Phase {
  if (config.birth) return "born";
  if (now > config.lockTime) return "locked";
  return "open";
}
