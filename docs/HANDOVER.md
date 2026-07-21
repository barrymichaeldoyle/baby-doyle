# Baby Doyle — Handover

Practical state of the project and the exact steps to get it running. Read
alongside [`PLAN.md`](./PLAN.md) (design decisions) and [`../SPEC.md`](../SPEC.md)
(the product spec).

Last updated: 2026-07-21.

## TL;DR

The whole app is built (all six milestones' worth of UI + Convex functions) and
**runs locally against the Convex dev deployment** — verified end-to-end (submit,
upsert-by-email, email-safe queries, validation, lock). Remaining before launch:
add two photos, and provision + deploy to **production** (Milestone 6).

## What's done

- **Next.js 16 + App Router + Tailwind v4** scaffold, themed baby-blue, Nunito
  font, mobile-first, high-contrast.
- **Phase engine** — `src/config.ts` is the single source of truth
  (`open` / `locked` / `born`). `app/page.tsx` renders per phase.
- **Convex backend** — `convex/schema.ts` (predictions table, `by_email`
  index) and `convex/predictions.ts` (`submitPrediction` upsert with
  server-side lock + validation, `getPredictions` that never leaks emails,
  `getMyPrediction`). Dev deployment provisioned; `convex/_generated/` is
  committed.
- **UI** — hero + countdown, prediction form (with load-my-guess by email and
  the "Thanks Aunt Sue!" confirmation), realtime timeline board, locked banner,
  born-phase name reveal + leaderboard + confetti.
- **Verified** — `pnpm dev` renders the open-phase form; `npx convex run` tests
  confirmed submit/upsert/validation/email-privacy all work.
- **Tooling** — `pnpm lint` (oxlint), `pnpm format:check` (oxfmt), and
  `tsc --noEmit` all pass clean.

## ⚠️ Bug found & fixed: lockTime was a year early

The spec's `lockTime: 1755640740000` is actually **2025**-08-19, not 2026 as its
comment claims — so the app locked immediately. Corrected to `1787176740000`
(2026-08-19T21:59:00Z) in `src/config.ts`, `convex/constants.ts`, and `SPEC.md`.

## What's NOT done (needs Barry)

### 1. Add the two photos to `/public`

- `public/caitlyn.jpg` — shown pre-birth in the hero.
- `public/baby.jpg` — shown in the `born` phase (path is set in
  `config.birth.photoSrc`).

Missing photos degrade gracefully to an emoji (🤰 / 👶) — the app won't break,
it just won't have the real pictures.

## Run it locally

```bash
npx convex dev        # terminal 1 (leave running)
pnpm dev              # terminal 2 -> http://localhost:3000
```

## Testing the phases

- **open** — the default (today's date is before the lock).
- **locked** — temporarily set `config.lockTime` to a past timestamp (e.g. `0`),
  or wait until after 2026-08-19 23:59 SAST. The form is replaced by the locked
  banner; the board stays. The lock is also enforced in the mutation, so try
  submitting via the console to confirm it rejects.
- **born** — fill in `config.birth` (see the commented example in
  `src/config.ts`), reload. You get the name reveal, baby photo, leaderboard,
  and a one-time confetti burst. Set it back to `null` to return to open/locked.

## Deploy to Vercel (Milestone 6)

1. Push to GitHub, import the repo in Vercel.
2. Provision **production** Convex: `npx convex deploy` (or connect Convex's
   Vercel integration) to get a prod deployment URL.
3. Set `NEXT_PUBLIC_CONVEX_URL` in Vercel project env vars to the **prod** URL.
4. Deploy. To flip phases later, edit `src/config.ts` and redeploy.

## Reading the emails (birth announcement)

The app never sends email. To email everyone when the baby arrives, open the
**Convex dashboard → Data → predictions** table and export/read the `email`
column. Emails are deliberately never exposed through any query.

## Gotchas / notes

- `lockTime` lives in **two** places on purpose: `src/config.ts` (client/UI)
  and `convex/constants.ts` (`LOCK_TIME`, server enforcement). Keep them equal.
- Times: we store UTC ms and display in `Africa/Johannesburg`. SA has no DST, so
  `app/lib/time.ts` converts native inputs using a constant `+02:00` offset.
- Next.js 16 runs Turbopack by default and uses async `params`/`searchParams`
  (not relevant to this single static route, but keep it in mind).
