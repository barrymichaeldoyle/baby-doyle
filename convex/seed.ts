// Dev helper to load demo guesses so the board can be viewed at scale.
//
//   npx convex run seed:seed        # load ~20 demo guesses
//   npx convex run seed:clear       # remove only the demo guesses
//
// Safe by design: both refuse to run if any REAL guess exists (anything whose
// email isn't a seedN@example.com demo address), so they can never touch data
// from actual people. Internal functions, so they're never exposed to the app.
import { internalMutation, type MutationCtx } from "./_generated/server";

const DEMO_EMAIL = /^seed\d+@example\.com$/;

// name, "YYYY-MM-DDTHH:MM" in SAST. Clustered around the 9 Sep due date with a
// few outliers, plus same-day guesses to show stacking and ties.
const SEED: [string, string][] = [
  ["Aunt Sue", "2026-09-09T12:00"],
  ["Uncle Pete", "2026-09-09T06:15"],
  ["Gran Mary", "2026-09-09T18:45"],
  ["Cousin Tom", "2026-09-08T22:00"],
  ["Lisa", "2026-09-10T09:30"],
  ["Dave", "2026-09-10T14:00"],
  ["Sarah", "2026-09-07T03:20"],
  ["Mike", "2026-09-12T14:35"],
  ["Nana", "2026-09-11T07:00"],
  ["Grandpa Joe", "2026-09-11T20:10"],
  ["Emma", "2026-09-05T11:11"],
  ["Jack", "2026-09-14T16:40"],
  ["Chloe", "2026-09-06T13:00"],
  ["Ben", "2026-09-13T05:05"],
  ["Kate", "2026-09-15T19:30"],
  ["Ryan", "2026-08-31T23:50"],
  ["Zoe", "2026-09-03T08:00"],
  ["Liam", "2026-09-18T10:20"],
  ["Olivia", "2026-09-19T15:00"],
  ["Noah", "2026-09-20T09:45"],
];

async function clearDemo(ctx: MutationCtx) {
  const all = await ctx.db.query("predictions").collect();
  const real = all.filter((r) => !DEMO_EMAIL.test(r.email));
  if (real.length > 0) {
    throw new Error(
      `Refusing to run: ${real.length} real guess(es) exist. This helper only touches demo data.`,
    );
  }
  for (const row of all) await ctx.db.delete(row._id);
}

export const seed = internalMutation({
  args: {},
  handler: async (ctx) => {
    await clearDemo(ctx);
    const now = Date.now();
    for (let i = 0; i < SEED.length; i++) {
      const [name, local] = SEED[i];
      await ctx.db.insert("predictions", {
        name,
        email: `seed${i}@example.com`,
        guessedAt: Date.parse(`${local}:00+02:00`),
        createdAt: now,
        updatedAt: now,
      });
    }
    return SEED.length;
  },
});

export const clear = internalMutation({
  args: {},
  handler: async (ctx) => {
    await clearDemo(ctx);
    return "cleared";
  },
});
