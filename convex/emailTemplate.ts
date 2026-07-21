import { LOCK_TIME } from "./constants";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type EmailKind = "welcome" | "update";

// Build the personal "edit your guess" link. We pass an opaque capability
// token (never the email) so no address ever appears in a URL.
export function predictionUrl(siteUrl: string, token: string): string {
  const url = new URL(siteUrl);
  url.searchParams.set("t", token);
  return url.toString();
}

// SAST has no DST, so shift by +2h and read UTC parts (no Intl tz data needed).
export function formatSast(ms: number): string {
  const d = new Date(ms + 2 * 60 * 60 * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${hh}:${mm}`;
}

// Just the day, e.g. "19 Aug", for the lock deadline.
function formatSastDay(ms: number): string {
  const d = new Date(ms + 2 * 60 * 60 * 1000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

const LOCK_LABEL = formatSastDay(LOCK_TIME);

function displayName(name: string): string {
  return name.trim() || "friend";
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

type Copy = {
  subject: string;
  preheader: string;
  lead: string;
  guessLabel: string;
};

function copyFor(kind: EmailKind, guestName: string, guess: string): Copy {
  if (kind === "update") {
    return {
      subject: "Your Baby Doyle guess is updated 💙",
      preheader: `Your new guess: ${guess}. Change it again any time before ${LOCK_LABEL}.`,
      lead: `Thanks, ${guestName}! Your guess has been updated.`,
      guessLabel: "You're now going with:",
    };
  }
  return {
    subject: "Your Baby Doyle guess is in! 💙",
    preheader: `Your guess: ${guess}. Change it any time before ${LOCK_LABEL}.`,
    lead: `Thanks, ${guestName}! Your guess is in.`,
    guessLabel: "You think he'll arrive:",
  };
}

export type GuessEmailArgs = {
  kind: EmailKind;
  name: string;
  guess: string;
  /** Prior guess, only for updates and only when it actually changed. */
  previousGuess?: string;
  updateUrl: string;
  photoUrl: string;
};

export type GuessEmail = { subject: string; html: string; text: string };

export function guessEmail({
  kind,
  name,
  guess,
  previousGuess,
  updateUrl,
  photoUrl,
}: GuessEmailArgs): GuessEmail {
  const guestName = displayName(name);
  const c = copyFor(kind, guestName, guess);

  const previousHtml =
    kind === "update" && previousGuess
      ? `<p style="margin:-12px 0 20px;font-size:13px;color:#94a3b8;">Previously: <s>${escapeHtml(previousGuess)}</s></p>`
      : "";

  const html = `<!doctype html>
<html><body style="margin:0;background:#eff6ff;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(c.preheader)}</div>
  <div style="max-width:480px;margin:0 auto;padding:24px;">
    <div style="background:#ffffff;border-radius:20px;padding:28px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,0.06);">
      <img src="${escapeHtml(photoUrl)}" width="144" height="144" alt="Caitlyn" style="display:block;width:144px;height:144px;box-sizing:border-box;margin:4px auto 24px;border:4px solid #93c5fd;border-radius:999px;box-shadow:0 0 0 4px #bfdbfe,0 4px 10px rgba(30,64,175,0.16);object-fit:cover;background:#dbeafe;overflow:hidden;text-align:center;line-height:136px;font-size:14px;font-weight:700;color:#2563eb;" />
      <h1 style="margin:0 0 8px;font-size:22px;color:#1e293b;">💙 Baby Doyle 💙</h1>
      <p style="margin:0 0 16px;font-size:16px;">${escapeHtml(c.lead)}</p>
      <p style="margin:0 0 6px;font-size:14px;color:#64748b;">${escapeHtml(c.guessLabel)}</p>
      <p style="margin:0 0 20px;font-size:20px;font-weight:800;color:#2563eb;">${escapeHtml(guess)}</p>
      ${previousHtml}
      <p style="margin:0 0 16px;font-size:15px;line-height:1.5;">
        We'll email you again when Baby Doyle actually arrives, with his name and the news.
        Until then, pop back and change your guess any time before guesses lock on ${escapeHtml(LOCK_LABEL)}.
      </p>
      <a href="${escapeHtml(updateUrl)}" style="display:block;margin:0 0 20px;padding:13px 20px;border-radius:999px;background:#2563eb;color:#ffffff;font-size:15px;font-weight:800;text-align:center;text-decoration:none;">
        Review or update your guess
      </a>
      <p style="margin:0;font-size:15px;">With love,<br/>Barry &amp; Caitlyn</p>
    </div>
    <p style="text-align:center;font-size:12px;color:#94a3b8;margin:16px 0 0;">
      You got this because you made a guess on Baby Doyle.<br />We'll only email you about your guess and his arrival.
    </p>
  </div>
</body></html>`;

  const previousText =
    kind === "update" && previousGuess ? [`Previously: ${previousGuess}`, ``] : [];

  const text = [
    c.lead,
    ``,
    `${c.guessLabel} ${guess}`,
    ...previousText,
    `We'll email you again when Baby Doyle actually arrives, with his name and the news.`,
    `You can change your guess any time before guesses lock on ${LOCK_LABEL}.`,
    `Review or update your guess: ${updateUrl}`,
    ``,
    `With love,`,
    `Barry & Caitlyn`,
  ].join("\n");

  return { subject: c.subject, html, text };
}
