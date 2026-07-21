import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { formatSast, welcomeHtml, WELCOME_EMAIL_SUBJECT, welcomeText } from "./emailTemplate";

// Sends a one-time confirmation email to a first-time guest via Resend.
// Configure in Convex (not Vercel): the action runs in Convex.
//   npx convex env set RESEND_API_KEY re_xxx
//   npx convex env set WELCOME_EMAIL_FROM "Barry & Caitlyn <barry@barrymichaeldoyle.com>"
// Until RESEND_API_KEY is set, this is a safe no-op (guesses still save fine).

export const sendWelcome = internalAction({
  args: { name: v.string(), email: v.string(), guessedAt: v.number() },
  handler: async (_ctx, args) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn("RESEND_API_KEY not set; skipping welcome email.");
      return;
    }
    const from = process.env.WELCOME_EMAIL_FROM ?? "Barry & Caitlyn <barry@barrymichaeldoyle.com>";
    const guess = formatSast(args.guessedAt);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [args.email],
        subject: WELCOME_EMAIL_SUBJECT,
        html: welcomeHtml(args.name, guess),
        text: welcomeText(args.name, guess),
      }),
    });

    if (!res.ok) {
      // Throwing lets Convex retry the scheduled action.
      throw new Error(`Resend error ${res.status}: ${await res.text()}`);
    }
  },
});
