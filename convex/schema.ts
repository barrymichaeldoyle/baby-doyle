import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  predictions: defineTable({
    name: v.string(),
    // Stored lowercased. Treated as the unique key for a prediction (upsert).
    email: v.string(),
    // Predicted birth time, UTC milliseconds.
    guessedAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_email", ["email"]),
});
