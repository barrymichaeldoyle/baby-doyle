import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // convex-test requires the edge runtime. Pure Node tests opt out per-file
    // with `// @vitest-environment node` (needed for full Intl timezone data).
    environment: "edge-runtime",
    include: ["**/*.test.ts"],
  },
});
