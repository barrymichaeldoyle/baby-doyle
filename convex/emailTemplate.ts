import { LOCK_TIME } from "./constants";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL_DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const FULL_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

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

// Full SA-style date and time for the one-off birth announcement, e.g.
// "Sunday, 13 September 2026 at 18:52". Mirrors app/lib/time.ts's
// formatSastFull, reimplemented here (no Intl) to match this file's existing
// SAST math and keep the email template dependency-free.
export function formatSastFull(ms: number): string {
  const d = new Date(ms + 2 * 60 * 60 * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${FULL_DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${FULL_MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} at ${hh}:${mm}`;
}

// "1st", "2nd", "3rd", "4th", ... "11th", "21st".
function ordinal(n: number): string {
  const j = n % 10;
  const k = n % 100;
  if (j === 1 && k !== 11) return `${n}st`;
  if (j === 2 && k !== 12) return `${n}nd`;
  if (j === 3 && k !== 13) return `${n}rd`;
  return `${n}th`;
}

// Signed-magnitude duration label, e.g. "2 days, 3 hrs, 14 min off". Mirrors
// app/lib/time.ts's formatDiff so the email and site agree.
function formatDiffLabel(ms: number): string {
  const total = Math.abs(Math.round(ms / 60000));
  if (total === 0) return "Spot on! \u{1F3AF}";

  const minutes = total % 60;
  const hours = Math.floor(total / 60) % 24;
  const days = Math.floor(total / 60 / 24);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ${days === 1 ? "day" : "days"}`);
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? "hr" : "hrs"}`);
  if (minutes > 0) parts.push(`${minutes} min`);

  return `${parts.join(", ")} off`;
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

export type BirthEmailArgs = {
  /** The guest's own name, for the greeting. */
  name: string;
  babyName: string;
  /** Actual birth time, UTC milliseconds. */
  bornAt: number;
  weightKg: number;
  lengthCm: number;
  headCm: number;
  /** This guest's own guess, UTC milliseconds. */
  guessedAt: number;
  /** |guessedAt - bornAt|, in milliseconds. */
  diffMs: number;
  /** 1-based position among all guesses, closest first (ties share a rank). */
  rank: number;
  totalGuesses: number;
  isWinner: boolean;
  /** Link back to the site (via predictionUrl), so their row is highlighted on the leaderboard. */
  leaderboardUrl: string;
  /** Baby's photo. Until it's uploaded this 404s and gracefully falls back to centered alt text, same as the guess email's photo. */
  photoUrl: string;
};

export type BirthEmail = { subject: string; html: string; text: string };

export function birthEmail({
  name,
  babyName,
  bornAt,
  weightKg,
  lengthCm,
  headCm,
  guessedAt,
  diffMs,
  rank,
  totalGuesses,
  isWinner,
  leaderboardUrl,
  photoUrl,
}: BirthEmailArgs): BirthEmail {
  const guestName = displayName(name);
  const bornLabel = formatSastFull(bornAt);
  const guessLabel = formatSast(guessedAt);
  const diffLabel = formatDiffLabel(diffMs);
  const resultHeadline = isWinner
    ? "\u{1F3C6} Your guess was the closest of everyone!"
    : `You came in ${ordinal(rank)} place out of ${totalGuesses} guesses`;

  const subject = "Barry & Caitlyn Doyle's baby has arrived! 🎉";
  const preheader = `${babyName} arrived ${bornLabel}. See how your guess stacked up!`;

  const html = `<!doctype html>
<html><body style="margin:0;background:#eff6ff;font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <div style="max-width:480px;margin:0 auto;padding:24px;">
    <div style="background:#ffffff;border-radius:20px;padding:28px;text-align:center;box-shadow:0 1px 4px rgba(0,0,0,0.06);">
      <img src="${escapeHtml(photoUrl)}" width="144" height="144" alt="${escapeHtml(babyName)}" style="display:block;width:144px;height:144px;box-sizing:border-box;margin:4px auto 20px;border:4px solid #93c5fd;border-radius:999px;box-shadow:0 0 0 4px #bfdbfe,0 4px 10px rgba(30,64,175,0.16);object-fit:cover;background:#dbeafe;overflow:hidden;text-align:center;line-height:136px;font-size:14px;font-weight:700;color:#2563eb;" />
      <h1 style="margin:0 0 8px;font-size:22px;color:#1e293b;">💙 He's here! 💙</h1>
      <p style="margin:0 0 16px;font-size:16px;">Hi ${escapeHtml(guestName)}! Meet…</p>
      <p style="margin:0 0 4px;font-size:20px;font-weight:800;color:#1e293b;">${escapeHtml(babyName)} 🎉</p>
      <p style="margin:0 0 16px;font-size:14px;color:#64748b;">Born ${escapeHtml(bornLabel)}</p>
      <p style="margin:0 0 24px;font-size:14px;color:#475569;">
        ${weightKg.toFixed(3)} kg&nbsp;&middot;&nbsp;${lengthCm} cm&nbsp;&middot;&nbsp;${headCm} cm head
      </p>

      <div style="margin:0 0 20px;padding:18px;border-radius:16px;background:#eff6ff;">
        <p style="margin:0 0 6px;font-size:16px;font-weight:800;color:#2563eb;">${escapeHtml(resultHeadline)}</p>
        <p style="margin:0;font-size:13px;color:#64748b;">Your guess: ${escapeHtml(guessLabel)} &middot; ${escapeHtml(diffLabel)}</p>
      </div>

      <a href="${escapeHtml(leaderboardUrl)}" style="display:block;margin:0 0 20px;padding:13px 20px;border-radius:999px;background:#2563eb;color:#ffffff;font-size:15px;font-weight:800;text-align:center;text-decoration:none;">
        See the full leaderboard
      </a>
      <p style="margin:0;font-size:15px;">With love,<br/>Barry &amp; Caitlyn</p>
    </div>
    <p style="text-align:center;font-size:12px;color:#94a3b8;margin:16px 0 0;">
      You got this because you guessed on Baby Doyle.<br />Thanks for playing along with us 💙
    </p>
  </div>
</body></html>`;

  const text = [
    `Hi ${guestName}!`,
    ``,
    `${babyName} is here! 🎉`,
    `Born ${bornLabel}`,
    `${weightKg.toFixed(3)} kg, ${lengthCm} cm, ${headCm} cm head`,
    ``,
    resultHeadline,
    `Your guess: ${guessLabel} \u00b7 ${diffLabel}`,
    ``,
    `See the full leaderboard: ${leaderboardUrl}`,
    ``,
    `With love,`,
    `Barry & Caitlyn`,
  ].join("\n");

  return { subject, html, text };
}
