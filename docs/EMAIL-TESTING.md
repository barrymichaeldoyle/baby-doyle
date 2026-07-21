# Testing the guess emails

The app emails a guest when they make a **new** guess (`welcome`) and when they
**change** an existing guess (`update`). Both go through one Convex action,
`sendGuessEmail` in `convex/emails.ts`, via [Resend](https://resend.com).

The golden rule: **`npx convex dev` is a separate Convex deployment from prod,
with its own environment variables.** You arm dev independently, so testing here
never emails real prod guests.

## 1. Inspect the HTML without sending (cheapest)

With `pnpm dev` running, open <http://localhost:3000/email-preview>. It renders
both the `welcome` and `update` variants (HTML + plain-text) using the real
template. Caitlyn's photo loads because it's served from the same localhost
origin. Use this for copy/layout changes. The page 404s outside development.

## 2. Arm the dev Convex deployment

Set the same vars you use in prod, but **without `--prod`** so they land on dev:

```bash
npx convex env set RESEND_API_KEY re_xxx
npx convex env set WELCOME_EMAIL_FROM "Barry & Caitlyn <barry@barrymichaeldoyle.com>"
npx convex env set WELCOME_EMAIL_SITE_URL "http://localhost:3000"
```

Until `RESEND_API_KEY` is set on dev, the action is a safe no-op that logs a
warning, so it can't send by accident. Check what's set with
`npx convex env list`.

## 3. Fire a real send

**a) Invoke the action directly** (best for iterating: no DB rows, no date/lock
validation, and you can pick the variant):

```bash
# Welcome
npx convex run emails:sendGuessEmail \
  '{"kind":"welcome","name":"Barry","email":"barrydoyle18@gmail.com","token":"dev-test","guessedAt":1789034100000}'

# Update (shows the previous guess struck through)
npx convex run emails:sendGuessEmail \
  '{"kind":"update","name":"Barry","email":"barrydoyle18@gmail.com","token":"dev-test","guessedAt":1789034100000,"previousGuessedAt":1788000000000}'
```

`convex run` can call internal functions and defaults to the **dev** deployment.

**b) End-to-end through the app:** run `pnpm dev` + `npx convex dev`, submit a
guess with your own email (welcome), then change the date and save again
(update).

## 4. Inspect results

- Your own inbox (send to a real address you own).
- **Resend dashboard → Emails** logs every send with the exact rendered HTML and
  delivery status.
- Resend test recipients exercise delivery paths without a real inbox:
  `delivered@resend.dev`, `bounced@resend.dev`, `complained@resend.dev`.

## Gotchas with dev

- With `WELCOME_EMAIL_SITE_URL=http://localhost:3000`, the email's photo
  (`/caitlyn.jpg`) and the `?t=` edit link point at localhost, so in a real
  inbox the photo won't render and the link won't open. To see the **photo**
  render, point that var at the Vercel/prod URL (the image is publicly hosted
  there). The edit link still won't resolve cross-deployment, because the dev
  token doesn't exist in the prod database — expected, and only matters for a
  full link test.
- Everything here uses the dev key/deployment; prod guests are never touched.

See RUNBOOK §H for the production setup.
