import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { formatSast, guessEmail, predictionUrl } from "./emailTemplate";

// Sends a confirmation email to a guest via Resend: a welcome for a first-time
// guess, and an update note when someone changes an existing guess.
// Configure in Convex (not Vercel): the action runs in Convex.
//   npx convex env set RESEND_API_KEY re_xxx
//   npx convex env set WELCOME_EMAIL_FROM "Barry & Caitlyn <barry@barrymichaeldoyle.com>"
//   npx convex env set WELCOME_EMAIL_SITE_URL "https://baby.barrymichaeldoyle.com"
// Until RESEND_API_KEY is set, this is a safe no-op (guesses still save fine).

export const sendGuessEmail = internalAction({
  args: {
    kind: v.union(v.literal("welcome"), v.literal("update")),
    name: v.string(),
    email: v.string(),
    token: v.string(),
    guessedAt: v.number(),
    previousGuessedAt: v.optional(v.number()),
  },
  handler: async (_ctx, args) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn("RESEND_API_KEY not set; skipping guess email.");
      return;
    }
    const from = process.env.WELCOME_EMAIL_FROM ?? "Barry & Caitlyn <barry@barrymichaeldoyle.com>";
    const siteUrl = process.env.WELCOME_EMAIL_SITE_URL ?? "https://baby.barrymichaeldoyle.com";

    const { subject, html, text } = guessEmail({
      kind: args.kind,
      name: args.name,
      guess: formatSast(args.guessedAt),
      previousGuess:
        args.previousGuessedAt !== undefined ? formatSast(args.previousGuessedAt) : undefined,
      updateUrl: predictionUrl(siteUrl, args.token),
      photoUrl: new URL("/caitlyn.jpg", siteUrl).toString(),
    });

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [args.email], subject, html, text }),
    });

    if (!res.ok) {
      // Throwing lets Convex retry the scheduled action.
      throw new Error(`Resend error ${res.status}: ${await res.text()}`);
    }
  },
});
