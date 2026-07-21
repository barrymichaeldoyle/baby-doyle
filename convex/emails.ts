import { internalAction } from "./_generated/server";
import { v } from "convex/values";

// Sends a one-time confirmation email to a first-time guest via Resend.
// Configure in Convex (not Vercel): the action runs in Convex.
//   npx convex env set RESEND_API_KEY re_xxx
//   npx convex env set WELCOME_EMAIL_FROM "Baby Doyle <barry@barrymichaeldoyle.com>"
// Until RESEND_API_KEY is set, this is a safe no-op (guesses still save fine).

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// SAST has no DST, so shift by +2h and read UTC parts (no Intl tz data needed).
function formatSast(ms: number): string {
  const d = new Date(ms + 2 * 60 * 60 * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${hh}:${mm}`;
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "friend";
}

function welcomeHtml(name: string, guess: string): string {
  return `<!doctype html>
<html><body style="margin:0;background:#eff6ff;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <div style="max-width:480px;margin:0 auto;padding:24px;">
    <div style="background:#ffffff;border-radius:20px;padding:28px;box-shadow:0 1px 4px rgba(0,0,0,0.06);">
      <h1 style="margin:0 0 8px;font-size:22px;color:#1e293b;">Baby Doyle 💙</h1>
      <p style="margin:0 0 16px;font-size:16px;">Thanks, ${firstName(name)}! Your guess is in.</p>
      <p style="margin:0 0 6px;font-size:14px;color:#64748b;">You think he'll arrive:</p>
      <p style="margin:0 0 20px;font-size:20px;font-weight:800;color:#2563eb;">${guess}</p>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.5;">
        We'll email you again when Baby Doyle actually arrives, with his name and the news.
        Until then, feel free to pop back and change your guess any time before predictions lock.
      </p>
      <p style="margin:0;font-size:15px;">With love,<br/>Caitlyn &amp; Barry</p>
    </div>
    <p style="text-align:center;font-size:12px;color:#94a3b8;margin:16px 0 0;">
      You're getting this because you made a guess on Baby Doyle. No further emails except the birth announcement.
    </p>
  </div>
</body></html>`;
}

function welcomeText(name: string, guess: string): string {
  return [
    `Thanks, ${firstName(name)}! Your Baby Doyle guess is in.`,
    ``,
    `You think he'll arrive: ${guess}`,
    ``,
    `We'll email you again when Baby Doyle actually arrives, with his name and the news.`,
    `You can change your guess any time before predictions lock.`,
    ``,
    `With love,`,
    `Caitlyn & Barry`,
  ].join("\n");
}

export const sendWelcome = internalAction({
  args: { name: v.string(), email: v.string(), guessedAt: v.number() },
  handler: async (_ctx, args) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn("RESEND_API_KEY not set; skipping welcome email.");
      return;
    }
    const from = process.env.WELCOME_EMAIL_FROM ?? "Baby Doyle <barry@barrymichaeldoyle.com>";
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
        subject: "Your Baby Doyle guess is in! 💙",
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
