import { describe, expect, it } from "vitest";
import { formatSast, guessEmail, predictionUrl } from "./emailTemplate";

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
