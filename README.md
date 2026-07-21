# Baby Doyle 💙

A mobile-first web app where friends & family predict the day and time (to the
minute) Baby Doyle arrives. Due **9 September 2026**. Ship it whenever it's
ready (sooner is better); the **1 August 2026 baby shower** is a hard deadline
and the day the most guesses will come in.

- **Stack:** Next.js 16 (App Router) · Convex (realtime DB + functions) ·
  Tailwind CSS v4 · deployed on Vercel
- **Tooling:** pnpm · oxlint · oxfmt · TypeScript

## Quick start

```bash
pnpm install
npx convex dev      # terminal 1: provisions Convex + writes .env.local (leave running)
pnpm dev            # terminal 2: http://localhost:3000
```

`npx convex dev` requires a one-time browser login and generates
`convex/_generated/` (committed to the repo). See
[`docs/HANDOVER.md`](docs/HANDOVER.md) if anything doesn't build.

## How it works

The app has three **phases**, driven entirely by [`src/config.ts`](src/config.ts)
with no admin UI. Barry edits config and redeploys.

| Phase    | When                             | Shows                                                              |
| -------- | -------------------------------- | ------------------------------------------------------------------ |
| `open`   | before the lock time             | hero, countdown, prediction form, live timeline board              |
| `locked` | after 2026-08-19 23:59 SAST      | read-only board + "locked" banner (lock also enforced server-side) |
| `born`   | when `config.birth` is filled in | name reveal, baby photo, leaderboard, confetti 🎉                  |

To flip to the born phase, fill in `config.birth` and redeploy. See the
**born-day runbook** in [`docs/RUNBOOK.md`](docs/RUNBOOK.md).

## Scripts

```bash
pnpm dev            # dev server (Turbopack)
pnpm build          # production build
pnpm test           # vitest (time helpers + Convex functions)
pnpm lint           # oxlint
pnpm format         # oxfmt (write)  ·  pnpm format:check to verify
```

## Project layout

```
src/config.ts        phase source of truth (open/locked/born)
convex/              schema + functions (submit/get predictions), server-side lock
app/                 layout, page (per-phase), components, time helpers, OG image
public/              add caitlyn.jpg and baby.jpg here
docs/                PLAN.md (design), HANDOVER.md (state + setup), RUNBOOK.md (ops)
```

## Docs

- [`docs/HANDOVER.md`](docs/HANDOVER.md): current state, setup, and what's left for Barry
- [`docs/RUNBOOK.md`](docs/RUNBOOK.md): deploy and born-day step-by-step
- [`docs/PLAN.md`](docs/PLAN.md): architecture and design decisions
- [`SPEC.md`](SPEC.md): the original product spec
