import { internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import { LOCK_TIME, MIN_GUESS, MAX_GUESS } from "./constants";

// Simple, permissive email shape check. We only need to catch typos, not
// validate deliverability.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Bound stored strings so a hostile client can't bloat the table.
const MAX_NAME_LEN = 100;
const MAX_EMAIL_LEN = 254; // RFC 5321 max email length

/**
 * Create or update a prediction, keyed by email (upsert).
 *
 * Enforces the lock server-side and validates inputs. Never trust the client:
 * the form does its own checks for UX, but this is the real gate.
 */
export const submitPrediction = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    guessedAt: v.number(),
  },
  handler: async (ctx, args) => {
    if (Date.now() > LOCK_TIME) {
      throw new Error("Predictions are locked. No more changes.");
    }

    const name = args.name.trim();
    const email = args.email.trim().toLowerCase();

    if (name.length === 0) {
      throw new Error("Please enter your name.");
    }
    if (name.length > MAX_NAME_LEN) {
      throw new Error("That name is too long.");
    }
    if (email.length > MAX_EMAIL_LEN || !EMAIL_RE.test(email)) {
      throw new Error("Please enter a valid email address.");
    }
    if (
      !Number.isInteger(args.guessedAt) ||
      args.guessedAt < MIN_GUESS ||
      args.guessedAt > MAX_GUESS
    ) {
      throw new Error("That date is out of range. Pick a day between 1 Aug and 20 Sep 2026.");
    }

    const now = Date.now();
    const existing = await ctx.db
      .query("predictions")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();

    if (existing) {
      // Backfill a token for any legacy row that predates the field.
      const token = existing.token ?? crypto.randomUUID();
      await ctx.db.patch(existing._id, {
        name,
        guessedAt: args.guessedAt,
        token,
        updatedAt: now,
      });

      // Only email on a real change of guess, so re-saving the same date (or
      // just fixing a name) stays quiet. Scheduled so it can't fail the save.
      if (existing.guessedAt !== args.guessedAt) {
        await ctx.scheduler.runAfter(0, internal.emails.sendGuessEmail, {
          kind: "update",
          name,
          email,
          token,
          guessedAt: args.guessedAt,
          previousGuessedAt: existing.guessedAt,
        });
      }
      return existing._id;
    }

    const token = crypto.randomUUID();
    const id = await ctx.db.insert("predictions", {
      name,
      email,
      guessedAt: args.guessedAt,
      token,
      createdAt: now,
      updatedAt: now,
    });

    // First-time guest: send a one-time confirmation email. Scheduled so it
    // runs after this transaction commits and can never fail the guess.
    await ctx.scheduler.runAfter(0, internal.emails.sendGuessEmail, {
      kind: "welcome",
      name,
      email,
      token,
      guessedAt: args.guessedAt,
    });

    return id;
  },
});

/**
 * All predictions for the public board / leaderboard.
 *
 * IMPORTANT: emails are NEVER returned to the client. Only name + guessedAt
 * (plus a stable id for React keys) leave the server.
 */
export const getPredictions = query({
  args: {},
  handler: async (ctx) => {
    // Intentionally unbounded: the board/leaderboard show every guess, and the
    // table is inherently tiny (friends & family). If this ever grew large,
    // switch to pagination.
    const all = await ctx.db.query("predictions").collect();
    return all.map((p) => ({
      id: p._id,
      name: p.name,
      guessedAt: p.guessedAt,
    }));
  },
});

/**
 * Resolve an "edit your guess" email link. The token is an unguessable
 * capability we minted for exactly one guest and mailed only to their address,
 * so returning that guest's own email here is safe (unlike getPredictions,
 * which must never leak emails). Returns null for an unknown/blank token.
 */
export const getByToken = query({
  args: { token: v.string() },
  handler: async (ctx, args) => {
    const token = args.token.trim();
    if (token.length === 0) return null;

    const existing = await ctx.db
      .query("predictions")
      .withIndex("by_token", (q) => q.eq("token", token))
      .unique();

    if (!existing) return null;
    return {
      id: existing._id,
      name: existing.name,
      email: existing.email,
      guessedAt: existing.guessedAt,
    };
  },
});

/**
 * Fetch the caller's own prediction by email, so returning users can view and
 * edit their guess while the app is open. Returns null if none exists.
 */
export const getMyPrediction = query({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    if (email.length === 0) return null;

    const existing = await ctx.db
      .query("predictions")
      .withIndex("by_email", (q) => q.eq("email", email))
      .unique();

    if (!existing) return null;
    return {
      name: existing.name,
      email,
      guessedAt: existing.guessedAt,
    };
  },
});

/**
 * Every guess with its email and token, for the one-off birth announcement
 * bulk send (convex/emails.ts). Internal only: unlike getPredictions, this
 * intentionally exposes emails, so it must never be reachable from the client.
 */
export const listForBirthAnnouncement = internalQuery({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("predictions").collect();
    return all.map((p) => ({
      id: p._id,
      name: p.name,
      email: p.email,
      guessedAt: p.guessedAt,
      token: p.token,
      birthEmailSentAt: p.birthEmailSentAt,
    }));
  },
});

/** Marks a guess as having received the birth announcement, so a re-run never double-sends. */
export const markBirthEmailSent = internalMutation({
  args: { id: v.id("predictions") },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { birthEmailSentAt: Date.now() });
  },
});
