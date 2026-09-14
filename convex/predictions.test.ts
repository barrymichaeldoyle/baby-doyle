/// <reference types="vite/client" />
import { convexTest } from "convex-test";
import { afterEach, describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

// A valid guess well within the sanity bounds and before the lock.
const GUESS = Date.parse("2026-09-12T14:35:00+02:00");
const GUESS2 = Date.parse("2026-09-10T08:00:00+02:00");

function setup() {
  return convexTest(schema, modules);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("submitPrediction", () => {
  test("inserts a prediction", async () => {
    const t = setup();
    await t.mutation(api.predictions.submitPrediction, {
      name: "Aunt Sue",
      email: "sue@example.com",
      guessedAt: GUESS,
    });
    const all = await t.query(api.predictions.getPredictions, {});
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ name: "Aunt Sue", guessedAt: GUESS });
  });

  test("upserts by email, case-insensitively", async () => {
    const t = setup();
    await t.mutation(api.predictions.submitPrediction, {
      name: "Aunt Sue",
      email: "Sue@Example.com",
      guessedAt: GUESS,
    });
    await t.mutation(api.predictions.submitPrediction, {
      name: "Aunt Susan",
      email: "sue@example.com",
      guessedAt: GUESS2,
    });
    const all = await t.query(api.predictions.getPredictions, {});
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ name: "Aunt Susan", guessedAt: GUESS2 });
  });

  test("rejects an invalid email", async () => {
    const t = setup();
    await expect(
      t.mutation(api.predictions.submitPrediction, {
        name: "X",
        email: "not-an-email",
        guessedAt: GUESS,
      }),
    ).rejects.toThrow(/valid email/i);
  });

  test("rejects an out-of-range guess (past the 20 Sep cap)", async () => {
    const t = setup();
    await expect(
      t.mutation(api.predictions.submitPrediction, {
        name: "X",
        email: "x@y.com",
        guessedAt: Date.parse("2026-09-21T00:00:00+02:00"),
      }),
    ).rejects.toThrow(/out of range/i);
  });

  test("rejects an over-long name", async () => {
    const t = setup();
    await expect(
      t.mutation(api.predictions.submitPrediction, {
        name: "a".repeat(101),
        email: "x@y.com",
        guessedAt: GUESS,
      }),
    ).rejects.toThrow(/too long/i);
  });

  test("rejects after the lock time", async () => {
    const t = setup();
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse("2026-09-01T00:00:00Z")); // past the 19 Aug lock
    await expect(
      t.mutation(api.predictions.submitPrediction, {
        name: "Late",
        email: "late@example.com",
        guessedAt: GUESS,
      }),
    ).rejects.toThrow(/locked/i);
  });
});

describe("getPredictions", () => {
  test("never exposes email addresses", async () => {
    const t = setup();
    await t.mutation(api.predictions.submitPrediction, {
      name: "Aunt Sue",
      email: "sue@example.com",
      guessedAt: GUESS,
    });
    const all = await t.query(api.predictions.getPredictions, {});
    expect(all[0]).not.toHaveProperty("email");
    expect(Object.keys(all[0]).sort()).toEqual(["guessedAt", "id", "name"]);
  });
});

describe("getMyPrediction", () => {
  test("returns the caller's own record", async () => {
    const t = setup();
    await t.mutation(api.predictions.submitPrediction, {
      name: "Aunt Sue",
      email: "sue@example.com",
      guessedAt: GUESS,
    });
    const mine = await t.query(api.predictions.getMyPrediction, {
      email: "SUE@example.com",
    });
    expect(mine).toMatchObject({ name: "Aunt Sue", guessedAt: GUESS });
  });

  test("returns null when there is no match", async () => {
    const t = setup();
    const mine = await t.query(api.predictions.getMyPrediction, {
      email: "nobody@example.com",
    });
    expect(mine).toBeNull();
  });
});

describe("getByToken", () => {
  test("resolves a guess (with email) from its capability token", async () => {
    const t = setup();
    vi.useFakeTimers();
    vi.setSystemTime(Date.parse("2026-08-01T00:00:00Z")); // well before the 19 Aug lock
    await t.mutation(api.predictions.submitPrediction, {
      name: "Aunt Sue",
      email: "sue@example.com",
      guessedAt: GUESS,
    });

    // The token is minted server-side; read it back to simulate the email link.
    const token = await t.run(async (ctx) => {
      const row = await ctx.db.query("predictions").first();
      return row?.token;
    });
    expect(typeof token).toBe("string");

    const found = await t.query(api.predictions.getByToken, { token: token! });
    expect(found).toMatchObject({
      name: "Aunt Sue",
      email: "sue@example.com",
      guessedAt: GUESS,
    });

    // The leaderboard highlights the viewer's row by matching this id against
    // getPredictions' id, so the two must agree.
    const all = await t.query(api.predictions.getPredictions, {});
    expect(found?.id).toBe(all[0].id);
  });

  test("returns null for an unknown or blank token", async () => {
    const t = setup();
    expect(await t.query(api.predictions.getByToken, { token: "nope" })).toBeNull();
    expect(await t.query(api.predictions.getByToken, { token: "  " })).toBeNull();
  });
});
