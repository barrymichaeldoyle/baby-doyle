import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  predictions: defineTable({
    name: v.string(),
    // Stored lowercased. Treated as the unique key for a prediction (upsert).
    email: v.string(),
    // Predicted birth time, UTC milliseconds.
    guessedAt: v.number(),
    // Unguessable capability token for the "edit your guess" email link, so the
    // email address never travels in a URL. Optional only to tolerate any row
    // created before this field existed; every new row sets it.
    token: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_token", ["token"]),
});
