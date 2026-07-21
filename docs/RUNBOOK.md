# Baby Doyle — Runbook

Step-by-step for the operational moments. Everything here is **Barry's to do** —
it needs accounts, assets, or timing that can't be automated ahead of time.

---

## A. Add the photos

1. Drop `caitlyn.jpg` into `public/` (shown pre-birth).
2. Drop `baby.jpg` into `public/` (shown in the born phase).

Square-ish images look best (they're shown in a circle). Until they exist, the
app shows an emoji (🤰 / 👶) — nothing breaks.

---

## B. First-time deploy to production (do this early)

Do this once, as soon as the app is ready. Sooner is better. The 1 Aug baby
shower is a hard deadline and the busiest day for guesses, not the launch
moment, so there's no reason to wait for it.

1. **Push to GitHub** (if not already):

   ```bash
   git remote add origin <your-repo-url>   # if needed
   git push -u origin main
   ```

2. **Create the production Convex deployment** and note its URL:

   ```bash
   npx convex deploy
   ```

   This pushes the schema + functions to a **prod** deployment (separate data
   from dev, so it starts empty). Copy the printed prod URL
   (`https://<name>.convex.cloud`).

3. **Import the repo in Vercel** (vercel.com → New Project → pick the repo).

4. **Set Vercel environment variables** (Project → Settings → Environment
   Variables), for Production:
   - `NEXT_PUBLIC_CONVEX_URL` = the prod Convex URL from step 2
   - `NEXT_PUBLIC_SITE_URL` = your Vercel URL, e.g. `https://baby-doyle.vercel.app`
     (used for the social share image; optional but nice)
   - Convex's Vercel integration can also set the URL for you. Either way works.

5. **Deploy.** Open the URL on a phone and sanity-check: hero, countdown, submit
   a test guess, see it on the board. Then clear test data (see §G) once you're
   happy, so everyone starts from a clean board.

> **Tip:** Convex has an official Vercel integration that wires
> `CONVEX_DEPLOY_KEY` so `npx convex deploy` runs as part of the Vercel build.
> Optional, but it keeps prod functions in sync automatically on every push.

---

## C. The baby shower (1 Aug) — peak day

Nothing special to do here if B is done. The app has been live and `open` since
you deployed. The shower is just when to make sure everyone has the URL / QR
code, since it's the busiest guessing day. Predictions stay open until the lock.

---

## D. The lock (automatic — 2026-08-19 23:59 SAST)

No action needed. At the lock time the form is replaced by the "Predictions are
locked!" banner, and the server rejects any late submissions. The board stays
visible.

If you ever need to change the lock time, edit **both** (keep them equal) and
redeploy:

- `src/config.ts` → `lockTime`
- `convex/constants.ts` → `LOCK_TIME`

---

## E. Born day 🎉 (when the baby arrives)

1. Add the baby photo: `public/baby.jpg` (see §A).

2. Fill in `config.birth` in `src/config.ts` with the **real** birth time,
   name, and photo path:

   ```ts
   birth: {
     actualBirthAt: Date.parse("2026-09-11T14:35:00+02:00"), // real SAST time
     babyName: "TheRealName",
     photoSrc: "/baby.jpg",
   },
   ```

   `actualBirthAt` is what the leaderboard ranks against — get the SAST time
   right (the `+02:00` offset handles the timezone).

3. Commit and deploy:

   ```bash
   git add -A && git commit -m "It's a boy: reveal + leaderboard"
   git push        # Vercel auto-deploys
   ```

4. Open the site: name reveal, baby photo, leaderboard ranked by closest guess,
   winner gets 🏆 + a confetti burst. Announce the winner!

---

## F. Emailing the birth announcement

The app never sends email. To email everyone:

1. Open the **Convex dashboard** → your prod deployment → **Data** →
   `predictions` table.
2. Read/export the `email` column (emails are stored but never exposed through
   the app to anyone).
3. Send your announcement from your own email/tool.

---

## G. Clearing test data

Dev and prod have separate databases. To wipe test rows from a deployment, use
the Convex dashboard (Data → predictions → select all → delete), or run a small
`internalMutation` that deletes every row. There is intentionally no delete
function in the app itself.
