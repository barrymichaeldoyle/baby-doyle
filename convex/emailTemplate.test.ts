import { describe, expect, it } from "vitest";
import { birthEmail, formatSast, formatSastFull, guessEmail, predictionUrl } from "./emailTemplate";

const updateUrl = "https://baby.example.com/?t=sample-token-1234";
const photoUrl = "https://baby.example.com/caitlyn.jpg";

function welcome(name: string, guess = "Wed 9 Sep, 12:30") {
  return guessEmail({ kind: "welcome", name, guess, updateUrl, photoUrl });
}

describe("guess email template", () => {
  it("formats guesses in SAST", () => {
    expect(formatSast(Date.UTC(2026, 8, 9, 10, 30))).toBe("Wed 9 Sep, 12:30");
  });

  it("uses the guest's complete display name in both versions", () => {
    const { html, text } = welcome("  Aunt Sue  ");
    expect(html).toContain("Thanks, Aunt Sue!");
    expect(text).toContain("Thanks, Aunt Sue!");
  });

  it("escapes guest-controlled HTML", () => {
    const { html } = welcome("<script>alert(1)</script>", "<strong>tomorrow</strong>");

    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<strong>tomorrow</strong>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("&lt;strong&gt;tomorrow&lt;/strong&gt;");
  });

  it("builds an edit link from a capability token (no email in the URL)", () => {
    const url = predictionUrl("https://baby.example.com", "abc-123-token");
    expect(url).toBe("https://baby.example.com/?t=abc-123-token");
    expect(url).not.toContain("@");
  });

  it("includes the update link in both versions", () => {
    const { html, text } = welcome("Barry");
    expect(html).toContain("Review or update your guess");
    expect(text).toContain(updateUrl);
  });

  it("distinguishes welcome from update copy", () => {
    const first = welcome("Barry");
    const changed = guessEmail({
      kind: "update",
      name: "Barry",
      guess: "Wed 9 Sep, 12:30",
      previousGuess: "Sat 5 Sep, 12:00",
      updateUrl,
      photoUrl,
    });

    expect(first.subject).toContain("is in");
    expect(first.html).toContain("Your guess is in");

    expect(changed.subject).toContain("updated");
    expect(changed.html).toContain("has been updated");
    // The prior guess is shown only on updates.
    expect(changed.html).toContain("Sat 5 Sep, 12:00");
    expect(first.html).not.toContain("Previously");
  });

  it("includes Caitlyn's photo with a single-line, centered fallback", () => {
    const { html } = welcome("Barry");

    expect(html).toContain(`src="${photoUrl}"`);
    expect(html).toContain('alt="Caitlyn"');
    // Centering the broken-image alt relies on text-align + a line-height that
    // matches the circle's inner height (144 - 8px border), so keep them.
    expect(html).toContain("text-align:center");
    expect(html).toContain("line-height:136px");
    expect(html).toContain("border:4px solid #93c5fd");
  });

  it("centers the email card content", () => {
    expect(welcome("Barry").html).toContain("padding:28px;text-align:center");
  });
});

describe("birth announcement email", () => {
  const leaderboardUrl = "https://baby.example.com/?t=sample-token-1234";
  const photoUrl = "https://baby.example.com/owen.jpg"; // not uploaded yet

  function born(overrides: Partial<Parameters<typeof birthEmail>[0]> = {}) {
    return birthEmail({
      name: "Aunt Sue",
      babyName: "Owen Thomas Doyle",
      bornAt: Date.parse("2026-09-13T16:52:00Z"), // 18:52 SAST
      weightKg: 3.365,
      lengthCm: 54,
      headCm: 36,
      guessedAt: Date.parse("2026-09-13T03:05:00Z"),
      diffMs: 13 * 60 * 60_000 + 47 * 60_000,
      rank: 3,
      totalGuesses: 23,
      isWinner: false,
      leaderboardUrl,
      photoUrl,
      ...overrides,
    });
  }

  it("formats the full SA-style birth date and time", () => {
    expect(formatSastFull(Date.parse("2026-09-13T16:52:00Z"))).toBe(
      "Sunday, 13 September 2026 at 18:52",
    );
  });

  it("states the guest's position when they didn't win", () => {
    const { html, text } = born();
    expect(html).toContain("You came in 3rd place out of 23 guesses");
    expect(text).toContain("You came in 3rd place out of 23 guesses");
    expect(html).not.toContain("closest of everyone");
  });

  it("celebrates a winning guess distinctly", () => {
    const { html, text } = born({ rank: 1, isWinner: true, diffMs: 0 });
    expect(html).toContain("closest of everyone");
    expect(text).toContain("closest of everyone");
    expect(html).not.toContain("You came in");
  });

  it("uses one simple, click-encouraging subject regardless of result", () => {
    const winner = born({ rank: 1, isWinner: true, diffMs: 0 });
    const other = born();
    expect(winner.subject).toBe("Barry & Caitlyn Doyle's baby has arrived! 🎉");
    expect(other.subject).toBe(winner.subject);
  });

  it("uses correct ordinal suffixes", () => {
    expect(born({ rank: 1 }).html).toContain("1st place");
    expect(born({ rank: 2 }).html).toContain("2nd place");
    expect(born({ rank: 3 }).html).toContain("3rd place");
    expect(born({ rank: 4 }).html).toContain("4th place");
    expect(born({ rank: 11 }).html).toContain("11th place");
    expect(born({ rank: 21 }).html).toContain("21st place");
  });

  it("shows the guest's own guess and how far off it was", () => {
    const { html, text } = born();
    expect(html).toContain(`Your guess: ${formatSast(Date.parse("2026-09-13T03:05:00Z"))}`);
    expect(html).toContain("13 hrs, 47 min off");
    expect(text).toContain("13 hrs, 47 min off");
  });

  it("includes the baby's stats", () => {
    const { html, text } = born();
    expect(html).toContain("3.365 kg");
    expect(html).toContain("54 cm");
    expect(html).toContain("36 cm head");
    expect(text).toContain("3.365 kg, 54 cm, 36 cm head");
  });

  it("links to the leaderboard (with the guest's token, for row highlighting)", () => {
    const { html, text } = born();
    expect(html).toContain(`href="${leaderboardUrl}"`);
    expect(text).toContain(leaderboardUrl);
  });

  it("degrades gracefully before the baby photo is uploaded, like the guess email", () => {
    const { html } = born();
    expect(html).toContain(`src="${photoUrl}"`);
    expect(html).toContain('alt="Owen Thomas Doyle"');
    expect(html).toContain("text-align:center");
    expect(html).toContain("line-height:136px");
  });

  it("escapes guest- and baby-name HTML", () => {
    const { html } = born({ name: "<script>alert(1)</script>", babyName: "<b>Owen</b>" });
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<b>Owen</b>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("&lt;b&gt;Owen&lt;/b&gt;");
  });
});
