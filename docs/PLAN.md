# Baby Doyle — Plan & Design Decisions

Companion to [`../SPEC.md`](../SPEC.md). Records how the spec was turned into
code and the decisions made along the way, so a future session can pick up
without re-deriving everything.

## Milestone status

| #   | Milestone                                        | Status     | Notes                                                                 |
| --- | ------------------------------------------------ | ---------- | --------------------------------------------------------------------- |
| 1   | Repo setup, Convex schema, theme, config         | ✅ Built   | `src/config.ts`, `convex/schema.ts`, baby-blue Tailwind theme, Nunito |
| 2   | Prediction form + upsert + confirmation          | ✅ Built   | `PredictionForm.tsx`, `submitPrediction`                              |
| 3   | Public predictions timeline (realtime)           | ✅ Built   | `PredictionsBoard.tsx` via `useQuery`                                 |
| 4   | Lock enforcement + locked-state UI               | ✅ Built   | server-side in mutation + live client check in `PredictionApp.tsx`    |
| 5   | Born-state: reveal, photo, leaderboard, confetti | ✅ Built   | `BornView.tsx`, `Leaderboard.tsx`, canvas-confetti                    |
| 6   | Polish: mobile QA, copy, deploy                  | ⏳ Pending | needs a running deployment first — see HANDOVER                       |

"Built" = code written, typechecks apart from the expected missing
`convex/_generated/` (see HANDOVER). Not yet run end-to-end because Convex
provisioning is a manual login step.

## Architecture

```
src/config.ts              phase source of truth (open/locked/born)
convex/
  schema.ts                predictions table + by_email index
  constants.ts             LOCK_TIME + sanity bounds (server mirror of config)
  predictions.ts           submitPrediction / getPredictions / getMyPrediction
  _generated/              created by `npx convex dev` (NOT in repo yet)
app/
  layout.tsx               Nunito, metadata/viewport, wraps <Providers>
  providers.tsx            ConvexProvider (or a friendly SetupNotice)
  page.tsx                 server component: picks phase, composes sections
  globals.css              Tailwind v4 theme + sky gradient
  lib/time.ts              SAST<->UTC conversion + formatting helpers
  components/
    Hero.tsx               title + photo + (countdown | name reveal)
    Countdown.tsx          live countdown to due date (client)
    PredictionApp.tsx      client: open-vs-locked live, renders form + board
    PredictionForm.tsx     form, upsert, load-my-guess, confirmation
    PredictionsBoard.tsx   realtime Aug–Oct timeline, tap a day for details
    Leaderboard.tsx        ranked by |guess - actual|, winner highlighted
    BornView.tsx           leaderboard + one-time confetti
    HeroPhoto.tsx          circular photo with emoji fallback
```

## Key decisions

- **Phase split location.** `born` is a deploy-time config flag, decided on the
  server (stable, static-render-safe). `open` vs `locked` is time-based, so the
  client computes it live (`PredictionApp`) from `lockTime` — the server passes
  an `initiallyLocked` snapshot only to keep the first paint hydration-safe. The
  clock never un-locks (false→true only).

- **Server-side lock is the real gate.** `submitPrediction` rejects when
  `Date.now() > LOCK_TIME`. The UI lock is UX only.

- **Emails never reach the client.** `getPredictions` returns `{id, name,
guessedAt}` only. `getMyPrediction` echoes back just the email the caller
  already supplied. Barry reads emails from the Convex dashboard.

- **Time handling.** Store UTC ms; display `Africa/Johannesburg`. SA has no DST,
  so native date+time inputs are converted with a constant `+02:00` offset
  (`sastInputToUtcMs`) — no date library needed. Display uses `Intl` with the
  IANA zone.

- **Upsert by email.** Email (lowercased, trimmed) is the identity; `by_email`
  index makes lookup + upsert cheap. No auth, per spec.

- **Timeline design.** A horizontally scrollable continuous axis of every SAST
  day from Aug 1 to Oct 31, dots stacked per populated day (capped at 6 + "+N"),
  the due date marked in pink, tap a day to list names + times below. Realtime
  via Convex `useQuery`.

- **Confetti once.** Guarded by a `localStorage` flag keyed to the birth
  timestamp, so a refresh doesn't re-fire.

- **Photos optional.** `HeroPhoto` falls back to an emoji if the asset is
  missing, so the app looks fine before Barry adds the real pictures.

## Deviations / assumptions vs spec

- Added `config.heroPhotoSrc` (`/caitlyn.jpg`) — the spec implied Caitlyn's
  photo but didn't name the field.
- Added `getPhase()` helper to `config.ts` for SSR/tests; the live UI uses its
  own client check as described above.
- Components live under `app/components` (co-located) while config stays at
  `src/config.ts` per the spec's explicit path.

## Ideas for polish (Milestone 6, not started)

- Real photos + an OG/social preview image and favicon (currently the default).
- Subtle cloud/star motifs (a `.animate-float` helper already exists in CSS).
- Manual mobile QA pass (iOS Safari zoom, touch targets) once it runs.
- Consider a tiny "X people have guessed" nudge near the form.
