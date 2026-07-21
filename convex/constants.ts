// Server-side mirror of the lock time and sanity bounds.
//
// These are duplicated from `src/config.ts` on purpose: Convex functions run in
// a separate runtime and must enforce the lock themselves (never trust the
// client). If you change `lockTime` in src/config.ts, change LOCK_TIME too.

/** Predictions lock at 2026-08-19 23:59 SAST. Mirror of config.lockTime. */
export const LOCK_TIME = 1787176740000; // 2026-08-19T21:59:00Z

// Loose sanity bounds for a guessed birth time, just enough to reject
// obviously-bogus values. The baby is due 2026-09-09.
// Keep these dates in sync with GUESS_MIN_DATE / GUESS_MAX_DATE in src/config.ts.
/** Earliest allowed guess: 2026-08-01 00:00 SAST. */
export const MIN_GUESS = Date.parse("2026-08-01T00:00:00+02:00");
/** Latest allowed guess: 2026-09-20 23:59 SAST. */
export const MAX_GUESS = Date.parse("2026-09-20T23:59:00+02:00");
