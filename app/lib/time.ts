// Time helpers. We store UTC milliseconds everywhere and display in SAST
// (Africa/Johannesburg). South Africa observes no daylight saving, so the
// offset is a constant +02:00, which makes converting the native date/time
// inputs to UTC reliable without a date library.

const SAST_TZ = "Africa/Johannesburg";
const SAST_OFFSET = "+02:00";

/** Convert native <input type=date> + <input type=time> (read as SAST) to UTC ms. */
export function sastInputToUtcMs(date: string, time: string): number {
  // e.g. "2026-09-12" + "14:35" -> "2026-09-12T14:35:00+02:00"
  return Date.parse(`${date}T${time}:00${SAST_OFFSET}`);
}

type SastParts = {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  weekday: string;
  monthShort: string;
};

function sastParts(ms: number): SastParts {
  const dtf = new Intl.DateTimeFormat("en-GB", {
    timeZone: SAST_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    weekday: "short",
  });
  const parts = Object.fromEntries(dtf.formatToParts(ms).map((p) => [p.type, p.value]));
  // en-US keeps every month to three letters ("Sep", not en-GB's "Sept").
  const monthShort = new Intl.DateTimeFormat("en-US", {
    timeZone: SAST_TZ,
    month: "short",
  }).format(ms);
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    hour: parts.hour === "24" ? "00" : parts.hour,
    minute: parts.minute,
    weekday: parts.weekday,
    monthShort,
  };
}

/** Prefill native inputs from a stored UTC ms (SAST wall-clock). */
export function utcMsToInputs(ms: number): { date: string; time: string } {
  const p = sastParts(ms);
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
  };
}

/** "yyyy-mm-dd" bucket key for a UTC ms, in SAST. */
export function sastDayKey(ms: number): string {
  const p = sastParts(ms);
  return `${p.year}-${p.month}-${p.day}`;
}

/** Human-friendly SAST timestamp, e.g. "Sat 12 Sep, 14:35". */
export function formatSast(ms: number): string {
  const p = sastParts(ms);
  return `${p.weekday} ${Number(p.day)} ${p.monthShort}, ${p.hour}:${p.minute}`;
}

/** Short SAST date, e.g. "Sat 12 Sep". */
export function formatSastDate(ms: number): string {
  const p = sastParts(ms);
  return `${p.weekday} ${Number(p.day)} ${p.monthShort}`;
}

/**
 * Full SA-style date and time for one-off announcements, e.g.
 * "Sunday, 13 September 2026 at 18:52". Day-month-year order, 24-hour clock.
 */
export function formatSastFull(ms: number): string {
  const dtf = new Intl.DateTimeFormat("en-ZA", {
    timeZone: SAST_TZ,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(dtf.formatToParts(ms).map((p) => [p.type, p.value]));
  const hour = parts.hour === "24" ? "00" : parts.hour;
  return `${parts.weekday}, ${parts.day} ${parts.month} ${parts.year} at ${hour}:${parts.minute}`;
}

/**
 * Signed-magnitude, human-readable difference, e.g. "2 days, 3 hrs, 14 min off"
 * or "Spot on!" for an exact match. Always uses the absolute value.
 */
export function formatDiff(ms: number): string {
  const total = Math.abs(Math.round(ms / 60000)); // whole minutes
  if (total === 0) return "Spot on! 🎯";

  const minutes = total % 60;
  const hours = Math.floor(total / 60) % 24;
  const days = Math.floor(total / 60 / 24);

  const parts: string[] = [];
  if (days > 0) parts.push(`${days} ${days === 1 ? "day" : "days"}`);
  if (hours > 0) parts.push(`${hours} ${hours === 1 ? "hr" : "hrs"}`);
  if (minutes > 0) parts.push(`${minutes} min`);

  return `${parts.join(", ")} off`;
}
