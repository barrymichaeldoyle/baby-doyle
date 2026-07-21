# Baby Doyle: Handover

Practical state of the project and the exact steps to get it running. Read
alongside [`PLAN.md`](./PLAN.md) (design decisions) and [`../SPEC.md`](../SPEC.md)
(the product spec).

Last updated: 2026-07-21.

## TL;DR

The whole app is built (all six milestones' worth of UI + Convex functions) and
**runs locally against the Convex dev deployment**, verified end-to-end (submit,
upsert-by-email, email-safe queries, validation, lock). Remaining before it goes
live: add two photos, and provision + deploy to **production** (Milestone 6).

## What's done

- **Next.js 16 + App Router + Tailwind v4** scaffold, themed baby-blue, Nunito
  font, mobile-first, high-contrast.
- **Phase engine**: `src/config.ts` is the single source of truth
  (`open` / `locked` / `born`). `app/page.tsx` renders per phase.
- **Convex backend**: `convex/schema.ts` (predictions table, `by_email`
  index) and `convex/predictions.ts` (`submitPrediction` upsert with
  server-side lock + validation, `getPredictions` that never leaks emails,
  `getMyPrediction`). Dev deployment provisioned; `convex/_generated/` is
  committed.
- **Welcome email** (`convex/emails.ts`): new guests get a one-time confirmation
  via Resend. Gated on `RESEND_API_KEY`, so it's a safe no-op until you set it
  up. See `RUNBOOK.md` §H.
- **UI**: hero + countdown, prediction form (with load-my-guess by email and
  the "Thanks Aunt Sue!" confirmation), realtime timeline board, locked banner,
  born-phase name reveal + leaderboard + confetti.
- **Polish (Milestone 6, partial)**: baby-blue favicon (`app/icon.svg`),
  generated social/OG share image (`app/opengraph-image.tsx` + twitter), metadata
  (openGraph/twitter/metadataBase). Timeline auto-scrolls to the due date on load.
- **Browser QA (390px mobile)**: verified end-to-end in Playwright: open phase,
  submit → "Thanks Aunt Sue!" confirmation, live board update, load-my-guess
  prefill, timeline day-tap detail, and the born phase (reveal + leaderboard
  "1 day off" + confetti). Only console message is the expected photo 404.
- **Verified backend**: `npx convex run` confirmed submit/upsert/validation/
  email-privacy all work against the real deployment.
- **Tests**: `pnpm test` (vitest) covers the SAST time helpers (conversion,
  round-trip, diff formatting) and the Convex functions (upsert, email privacy,
  validation, lock). 18 tests, all green.
- **Tooling**: `pnpm lint` (oxlint), `pnpm format:check` (oxfmt), and
  `tsc --noEmit` all pass clean.

## ⚠️ Bug found & fixed: lockTime was a year early

The spec's `lockTime: 1755640740000` is actually **2025**-08-19, not 2026 as its
comment claims, so the app locked immediately. Corrected to `1787176740000`
(2026-08-19T21:59:00Z) in `src/config.ts`, `convex/constants.ts`, and `SPEC.md`.

## What's NOT done (needs Barry)

These need your accounts/assets. See [`RUNBOOK.md`](./RUNBOOK.md) for
copy-paste steps.

### 1. Add the two photos to `/public`

- `public/caitlyn.jpg`: shown pre-birth in the hero.
- `public/baby.jpg`: shown in the `born` phase (path is set in
  `config.birth.photoSrc`).

Missing photos degrade gracefully to an emoji (🤰 / 👶). The app won't break,
it just won't have the real pictures.

### 2. Deploy to production (Convex prod + Vercel)

Provision a prod Convex deployment (`npx convex deploy`), set
`NEXT_PUBLIC_CONVEX_URL` (and optionally `NEXT_PUBLIC_SITE_URL`) in Vercel, and
deploy. Full steps in [`RUNBOOK.md`](./RUNBOOK.md) §B.

### 3. Born day

When the baby arrives, fill in `config.birth` and redeploy. See [`RUNBOOK.md`](./RUNBOOK.md) §E.

## Run it locally

```bash
npx convex dev        # terminal 1 (leave running)
pnpm dev              # terminal 2 -> http://localhost:3000
```

### Seed demo guesses (dev only)

To see the board/leaderboard at scale, load ~20 demo guesses:

```bash
npx convex run seed:seed     # load demo guesses
npx convex run seed:clear    # remove them
```

Both refuse to run if any real guess exists, so they can never touch real
people's data. Safe to leave in the repo (internal functions, never exposed to
the app), but you can delete `convex/seed.ts` before launch if you prefer.

## Testing the phases

- **open**: the default (today's date is before the lock).
- **locked**: temporarily set `config.lockTime` to a past timestamp (e.g. `0`),
  or wait until after 2026-08-19 23:59 SAST. The form is replaced by the locked
  banner; the board stays. The lock is also enforced in the mutation, so try
  submitting via the console to confirm it rejects.
- **born**: fill in `config.birth` (see the commented example in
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
