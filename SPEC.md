# Baby Doyle — Project Spec

## Overview

A mobile-first web app where friends & family predict the birth date and
time (to the minute) of Caitlyn & Barry Doyle's baby boy, due 9 Sep 2026.
Release as soon as it's ready; the 1 Aug 2026 baby shower is a hard deadline
and the day the most guesses will come in. Users are largely
non-technical and older, so prioritize simplicity, large touch targets,
and clear copy.

## Stack

- Next.js (App Router, TypeScript)
- Convex (database + server functions, realtime queries)
- Tailwind CSS
- Deployed on Vercel

## App Phases

The app phase is derived from a config file (`src/config.ts`), no admin
UI needed — Barry (a developer) updates config and redeploys:

1. `open` — predictions can be created/edited. Shows Caitlyn's cute
   photo, a countdown to the due date, the prediction form, and the
   public predictions board (timeline/scatter of all guesses).
2. `locked` — after 19 Aug 2026 23:59 SAST (2026-08-19T21:59:00Z).
   Derived automatically from LOCK_TIME. Predictions read-only. Board
   stays visible with "Predictions are locked! Now we wait..."
   messaging. Lock enforced SERVER-SIDE in mutations.
3. `born` — activated when Barry fills in the birth details in config:
   actual birth timestamp, baby's name, and photo (static asset in
   /public). App shows: name reveal (celebratory 🎉), baby photo, and
   the public leaderboard ranked by |guess - actual| in minutes, with
   the winner highlighted.

## Config (src/config.ts)

export const config = {
dueDate: "2026-09-09",
lockTime: 1787176740000, // 2026-08-19T21:59:00Z
birth: null as null | {
actualBirthAt: number; // UTC ms
babyName: string;
photoSrc: string; // e.g. "/baby.jpg"
},
};
// phase = birth ? "born" : now > lockTime ? "locked" : "open"
Note: lockTime must also be known to Convex functions (duplicate the
constant in convex/ or share via a common file).

## Data Model (convex/schema.ts)

predictions:

- name: string
- email: string (lowercased, unique — index by email)
- guessedAt: number (UTC ms timestamp of predicted birth)
- createdAt / updatedAt: number

## Convex Functions

- `submitPrediction(name, email, guessedAt)` — upsert by email.
  Reject if now > LOCK_TIME. Validate email format, guessedAt within
  Aug 1 – Oct 31 2026 (sanity bounds).
- `getPredictions()` — all predictions (name + guessedAt only; emails
  NEVER exposed to the client). Used for both the pre-birth board and
  post-birth leaderboard (client computes diff/ranking from the
  birth timestamp in config).
- `getMyPrediction(email)` — fetch existing prediction so returning
  users can view/edit their guess while phase is open.

## Pages

- `/` — single page, renders per phase. Sections:
  - Hero: title "Baby Doyle 💙", Caitlyn photo (born phase: baby
    photo + name reveal), countdown to due date.
  - Prediction form (open phase only).
  - Public board: pre-birth = predictions timeline; post-birth =
    leaderboard. Always visible to everyone.

## UX Requirements

- Mobile-first. Big buttons (min 48px), 16px+ inputs (avoids iOS zoom).
- Prediction form: Name, Email, Date (native date input), Time (native
  time input, minute precision). Native inputs preferred for older
  users. Confirmation state after submit: "Thanks Aunt Sue! Your guess:
  Sat 12 Sep, 14:35."
- Returning users: enter email to load and edit their existing
  prediction (while open).
- All times displayed in Africa/Johannesburg; store UTC.
- Copy notes: baby is a boy (known); the NAME is a surprise revealed
  at birth — include a playful teaser like "Name reveal at birth 🤫".
  NO name predictions.
- Predictions board (pre-birth): horizontal timeline (Aug–Oct) with
  dots per guess, clustered by day, tappable to show name + time. Live
  updates via Convex realtime queries.
- Leaderboard (post-birth): rank, name, guess, human-readable diff
  ("2 days, 3 hrs, 14 min off"). Winner gets a 🏆 and confetti
  (e.g. canvas-confetti) on first view.

## Theme

Baby blue palette: primary #93C5FD-ish blues, soft sky background,
white cards, rounded-2xl, gentle shadows. Cute but readable — high
contrast text, no tiny fonts. Optional subtle motifs: clouds, stars,
tiny footprints. Font: something friendly and rounded (e.g. Nunito).

## Email Collection

No emails are sent by the app. Emails are stored so Barry can read
them from the Convex dashboard and email everyone when the baby
arrives. Add note on form: "We'll only use your email to send you the
birth announcement."

## Non-Goals

- No admin UI, no name predictions, no authentication, no payments,
  no push notifications.

## Env Vars

- NEXT_PUBLIC_CONVEX_URL (from Convex)

## Milestones

1. Repo setup, Convex schema, theme scaffold, config file
2. Prediction form + upsert + confirmation flow
3. Public predictions timeline (realtime)
4. Lock enforcement + locked-state UI
5. Born-state: name reveal, photo, leaderboard, confetti (test by
   temporarily filling in config.birth)
6. Polish: mobile QA, copy review, deploy to Vercel
