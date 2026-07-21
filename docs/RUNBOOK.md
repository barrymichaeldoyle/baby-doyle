# Baby Doyle: Runbook

Step-by-step for the operational moments. Everything here is **Barry's to do**.
It needs accounts, assets, or timing that can't be automated ahead of time.

---

## A. Add the photos

1. Drop `caitlyn.jpg` into `public/` (shown pre-birth).
2. Drop `baby.jpg` into `public/` (shown in the born phase).

Square-ish images look best (they're shown in a circle). Until they exist, the
app shows an emoji (🤰 / 👶). Nothing breaks.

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

4. **Wire Convex auto-deploy** (already set up in `vercel.json`): the Vercel
   build runs `convex deploy` before `next build` whenever a `CONVEX_DEPLOY_KEY`
   is present, so every production push keeps prod functions in sync. To enable:
   - Convex dashboard → Project → **Settings → Generate a Production deploy key**.
   - Vercel → Project → **Settings → Environment Variables** → add
     `CONVEX_DEPLOY_KEY` = that key, **scoped to Production only**.
   - Without the key the build falls back to a plain `next build` (so previews
     and the very first deploy never break); Convex just won't auto-deploy until
     the key is set. Deploy Convex manually with `npx convex deploy` until then.

5. **Set the remaining Vercel environment variables** (Production):
   - `NEXT_PUBLIC_CONVEX_URL` = the prod Convex URL from step 2. (With the deploy
     key set, `convex deploy` also injects this into the build automatically.)
   - `NEXT_PUBLIC_SITE_URL` = the public URL, e.g. `https://baby.barrymichaeldoyle.com`
     (or the `*.vercel.app` URL for now). Used for the social share image.

6. **Deploy.** Open the URL on a phone and sanity-check: hero, countdown, submit
   a test guess, see it on the board. Then clear test data (see §G) once you're
   happy, so everyone starts from a clean board.

### Point baby.barrymichaeldoyle.com at Vercel

Squarespace is only the registrar; **Netlify DNS is authoritative** for
`barrymichaeldoyle.com` (its nameservers are `dns*.p06.nsone.net`). DNS records
go in Netlify. We just add a subdomain that points at Vercel.

1. In **Vercel** → Project → **Settings → Domains**, add
   `baby.barrymichaeldoyle.com`. Vercel shows the DNS record it wants (a CNAME
   to a `*.vercel-dns.com` target).
2. In **Netlify** → the domain's **DNS settings** → add a record:
   - Type: `CNAME`
   - Host / Name: `baby`
   - Data / Value: the target Vercel showed (e.g. `cname.vercel-dns.com`)
3. Wait for it to verify (usually minutes, up to a few hours). Vercel issues the
   HTTPS certificate automatically.
4. Set `NEXT_PUBLIC_SITE_URL=https://baby.barrymichaeldoyle.com` in Vercel and
   redeploy so the social preview image uses the real domain.

> This subdomain is independent of the main site; it won't affect
> `barrymichaeldoyle.com` itself.

*(Done — `baby.barrymichaeldoyle.com` is live over HTTPS.)*

---

## C. The baby shower (1 Aug): peak day

Nothing special to do here if B is done. The app has been live and `open` since
you deployed. The shower is just when to make sure everyone has the URL / QR
code, since it's the busiest guessing day. Predictions stay open until the lock.

---

## D. The lock (automatic, 2026-08-19 23:59 SAST)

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

   `actualBirthAt` is what the leaderboard ranks against, so get the SAST time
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

The app sends each new guest an automatic confirmation (see §H), but the birth
announcement is a bulk email you send yourself:

1. Open the **Convex dashboard** → your prod deployment → **Data** →
   `predictions` table.
2. Read/export the `email` column (emails are stored but never exposed through
   the app to anyone).
3. Send your announcement. Since the domain is already verified in Resend for the
   welcome email (§H), the easiest path is Resend's **Broadcasts** (dashboard) or
   its batch API, sending as `barry@barrymichaeldoyle.com`. Any tool works though.

---

## G. Clearing test data

Dev and prod have separate databases. To wipe test rows from a deployment, use
the Convex dashboard (Data → predictions → select all → delete), or run a small
`internalMutation` that deletes every row. There is intentionally no delete
function in the app itself.

---

## H. Guess emails (optional but nice)

When a **new** email address makes a guess, the app sends a one-time confirmation
from `barry@barrymichaeldoyle.com`; when someone **changes** an existing guess it
sends a short "guess updated" note (re-saving the same guess, or just fixing a
name, stays quiet). Both go through one Convex action (`convex/emails.ts`) via
[Resend](https://resend.com), scheduled after the guess saves so a mail problem
can never fail someone's guess. Until you set it up, it's a safe no-op.

Setup:

1. **Create a Resend account** and **add the domain** `barrymichaeldoyle.com`.
   Resend shows a set of DNS records (DKIM `TXT`, an SPF/MX record, optionally
   DMARC).
2. **Add those records in Netlify DNS** — Netlify's nameservers are authoritative
   for `barrymichaeldoyle.com` (Squarespace is only the registrar). Then click
   verify in Resend. This lets you send as any `@barrymichaeldoyle.com` address.
   *(Done — the domain is verified.)*
3. **Create a Resend API key** and set the email env vars on the **Convex**
   deployment (not Vercel, since the action runs in Convex). Set them on **prod**
   for the live site with `--prod`:
   ```bash
   npx convex env set RESEND_API_KEY re_xxx --prod
   npx convex env set WELCOME_EMAIL_FROM "Barry & Caitlyn <barry@barrymichaeldoyle.com>" --prod
   npx convex env set WELCOME_EMAIL_SITE_URL "https://baby.barrymichaeldoyle.com" --prod
   ```
   `WELCOME_EMAIL_FROM` and `WELCOME_EMAIL_SITE_URL` have sensible code defaults
   (the same values shown above), so the emails work even if unset — but set them
   explicitly so the env, not a hardcoded fallback, is the source of truth. The
   `WELCOME_EMAIL_SITE_URL` is what builds the email's photo URL and the `?t=`
   edit link, so it must be the real public site in prod. Check what's set with
   `npx convex env list --prod`.
4. **Preview / test:** open `http://localhost:3000/email-preview` for a no-send
   HTML preview, or follow **[EMAIL-TESTING.md](./EMAIL-TESTING.md)** to send real
   test emails from the **dev** deployment without touching prod guests. Watch
   `npx convex logs` if a send doesn't arrive.

To change the email copy or layout, edit `convex/emailTemplate.ts` (the action in
`convex/emails.ts` just wires it to Resend).
