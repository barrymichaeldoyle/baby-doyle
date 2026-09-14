import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { birthEmail, formatSast, guessEmail, predictionUrl } from "./emailTemplate";

type BirthAnnouncementGuess = {
  id: Id<"predictions">;
  name: string;
  email: string;
  guessedAt: number;
  token?: string;
  birthEmailSentAt?: number;
};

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

// Rank guesses by absolute distance from the real birth time. Mirrors
// app/lib/leaderboard.ts's rankPredictions (competition ranking: ties share a
// rank, and everyone tied for closest is a winner), reimplemented here to keep
// this file self-contained like the rest of the Convex email code.
function rankByCloseness<T extends { guessedAt: number }>(
  guesses: T[],
  actualBirthAt: number,
): (T & { diffMs: number; rank: number; isWinner: boolean })[] {
  const withDiff = guesses.map((g) => ({ ...g, diffMs: Math.abs(g.guessedAt - actualBirthAt) }));
  if (withDiff.length === 0) return [];
  const minDiff = Math.min(...withDiff.map((g) => g.diffMs));
  return withDiff.map((g) => ({
    ...g,
    rank: 1 + withDiff.filter((o) => o.diffMs < g.diffMs).length,
    isWinner: g.diffMs === minDiff,
  }));
}

/**
 * The one-off birth announcement, sent to every guest with their own result
 * (position, how close they were). Never runs automatically: invoke by hand
 * once, via `npx convex run emails:sendBirthAnnouncements '{...}' [--prod]`.
 *
 * Pass `dryRun: true` first to see exactly who would receive what (and who's
 * already been sent to, so a re-run is always safe) without sending or
 * marking anything. Only set `dryRun: false` once that looks right.
 */
export const sendBirthAnnouncements = internalAction({
  args: {
    dryRun: v.boolean(),
    babyName: v.string(),
    bornAt: v.number(),
    weightKg: v.number(),
    lengthCm: v.number(),
    headCm: v.number(),
  },
  handler: async (ctx, args) => {
    const guesses: BirthAnnouncementGuess[] = await ctx.runQuery(
      internal.predictions.listForBirthAnnouncement,
      {},
    );

    const ranked = rankByCloseness(guesses, args.bornAt);
    const totalGuesses = ranked.length;

    if (args.dryRun) {
      return ranked
        .sort((a, b) => a.rank - b.rank)
        .map((g) => ({
          name: g.name,
          email: g.email,
          rank: g.rank,
          totalGuesses,
          isWinner: g.isWinner,
          diffMs: g.diffMs,
          alreadySent: g.birthEmailSentAt !== undefined,
          hasToken: g.token !== undefined,
        }));
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      console.warn("RESEND_API_KEY not set; skipping birth announcement send.");
      return { sent: [], skipped: [], failed: [] };
    }
    const from = process.env.WELCOME_EMAIL_FROM ?? "Barry & Caitlyn <barry@barrymichaeldoyle.com>";
    const siteUrl = process.env.WELCOME_EMAIL_SITE_URL ?? "https://baby.barrymichaeldoyle.com";
    const photoUrl = new URL("/owen.jpg", siteUrl).toString();

    const sent: string[] = [];
    const skipped: string[] = [];
    const failed: { email: string; error: string }[] = [];

    for (const guest of ranked) {
      if (guest.birthEmailSentAt !== undefined) {
        skipped.push(guest.email);
        continue;
      }
      if (!guest.token) {
        // Legacy row from before tokens existed: no capability link to build.
        failed.push({ email: guest.email, error: "no token on this guess" });
        continue;
      }

      try {
        const { subject, html, text } = birthEmail({
          name: guest.name,
          babyName: args.babyName,
          bornAt: args.bornAt,
          weightKg: args.weightKg,
          lengthCm: args.lengthCm,
          headCm: args.headCm,
          guessedAt: guest.guessedAt,
          diffMs: guest.diffMs,
          rank: guest.rank,
          totalGuesses,
          isWinner: guest.isWinner,
          leaderboardUrl: predictionUrl(siteUrl, guest.token),
          photoUrl,
        });

        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ from, to: [guest.email], subject, html, text }),
        });

        if (!res.ok) {
          throw new Error(`Resend error ${res.status}: ${await res.text()}`);
        }

        await ctx.runMutation(internal.predictions.markBirthEmailSent, { id: guest.id });
        sent.push(guest.email);
      } catch (err) {
        failed.push({ email: guest.email, error: err instanceof Error ? err.message : String(err) });
      }
    }

    return { sent, skipped, failed };
  },
});
