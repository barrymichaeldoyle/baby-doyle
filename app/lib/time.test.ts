// @vitest-environment node
import { describe, expect, test } from "vitest";
import {
  formatDiff,
  formatSast,
  formatSastDate,
  formatSastFull,
  sastDayKey,
  sastInputToUtcMs,
  utcMsToInputs,
} from "./time";

// A known instant: 2026-09-12 14:35 SAST == 12:35 UTC.
const SEP12_1435_SAST = Date.parse("2026-09-12T12:35:00Z");

describe("sastInputToUtcMs", () => {
  test("reads native inputs as SAST (+02:00) and returns UTC ms", () => {
    expect(sastInputToUtcMs("2026-09-12", "14:35")).toBe(SEP12_1435_SAST);
  });

  test("midnight SAST maps to 22:00 UTC the previous day", () => {
    expect(sastInputToUtcMs("2026-09-09", "00:00")).toBe(Date.parse("2026-09-08T22:00:00Z"));
  });
});

describe("utcMsToInputs", () => {
  test("round-trips with sastInputToUtcMs", () => {
    for (const [d, t] of [
      ["2026-08-01", "00:00"],
      ["2026-09-12", "14:35"],
      ["2026-10-31", "23:59"],
    ] as const) {
      expect(utcMsToInputs(sastInputToUtcMs(d, t))).toEqual({ date: d, time: t });
    }
  });
});

describe("sastDayKey", () => {
  test("buckets by SAST calendar day, not UTC", () => {
    // 2026-09-08T23:00Z is 2026-09-09 01:00 SAST.
    expect(sastDayKey(Date.parse("2026-09-08T23:00:00Z"))).toBe("2026-09-09");
  });
});

describe("formatSast / formatSastDate", () => {
  test("formats a SAST timestamp for display", () => {
    expect(formatSast(SEP12_1435_SAST)).toBe("Sat 12 Sep, 14:35");
    expect(formatSastDate(SEP12_1435_SAST)).toBe("Sat 12 Sep");
  });
});

describe("formatSastFull", () => {
  test("formats a full SA-style date and time", () => {
    expect(formatSastFull(SEP12_1435_SAST)).toBe("Saturday, 12 September 2026 at 14:35");
  });
});

describe("formatDiff", () => {
  test("exact match", () => {
    expect(formatDiff(0)).toBe("Spot on! 🎯");
    expect(formatDiff(20_000)).toBe("Spot on! 🎯"); // 20s rounds to 0 minutes
  });

  test("singular vs plural units", () => {
    expect(formatDiff(60_000)).toBe("1 min off");
    expect(formatDiff(60 * 60_000)).toBe("1 hr off");
    expect(formatDiff(24 * 60 * 60_000)).toBe("1 day off");
  });

  test("composite duration, largest units first", () => {
    const ms = (2 * 24 * 60 + 3 * 60 + 14) * 60_000; // 2 days, 3 hrs, 14 min
    expect(formatDiff(ms)).toBe("2 days, 3 hrs, 14 min off");
  });

  test("uses absolute value (guess before or after both count)", () => {
    expect(formatDiff(-90 * 60_000)).toBe("1 hr, 30 min off");
  });
});
