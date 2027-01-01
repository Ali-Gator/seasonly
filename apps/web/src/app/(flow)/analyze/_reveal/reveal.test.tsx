import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Icon } from "@/components/ds";

import type { Result } from "../flow-state";
import { Analyzing, Blocked, Reveal } from "./steps";

const result = (reportId: string | null, agreement: Result["agreement"] = "agree"): Result => ({
  kind: "result",
  reportId,
  season: "soft-autumn",
  agreement,
  confidence: 0.5,
  photo: "ok",
  text: "personal",
});
const noop = () => {};
const text = (r: Result) =>
  renderToStaticMarkup(<Reveal result={r} onRetake={noop} onReport={noop} onTryAgain={noop} />)
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");

describe("Analyzing", () => {
  const steps = (html: string) => html.match(/<li\b.*?<\/li>/g) ?? [];
  const words = (html: string) => html.replace(/<[^>]+>/g, "");

  /** {@link openspec/specs/season-reveal/spec.md#scenario-analyzing-with-a-photo} */
  it("shows the face crop and four step lines, the two about the photo done", () => {
    const out = renderToStaticMarkup(<Analyzing cropUrl="blob:crop" />);
    expect(out).toMatch(/<img[^>]*src="blob:crop"/);
    const lines = steps(out);
    expect(lines.map(words)).toEqual([
      "Checked the light in your photo",
      "Found your skin, eye and hair colors",
      "Weighing your quiz answers",
      "Matching you to a season",
    ]);
    const check = renderToStaticMarkup(<Icon name="check" size={18} />);
    expect(lines.map((line) => line.includes(check))).toEqual([true, true, false, false]);
  });

  /** {@link openspec/specs/season-reveal/spec.md#scenario-analyzing-without-a-photo} */
  it("shows only the two quiz lines, no image and nothing about a photo, without a photo", () => {
    const out = renderToStaticMarkup(<Analyzing cropUrl={null} />);
    expect(steps(out).map(words)).toEqual([
      "Weighing your quiz answers",
      "Matching you to a season",
    ]);
    expect(out).not.toContain("<img");
    expect(words(out)).not.toMatch(/photo/i);
  });
});

describe("Reveal", () => {
  /** {@link openspec/specs/season-reveal/spec.md#requirement-the-reveal-shows-the-season-family} */
  it("offers Get my full report for a result with a report id", () => {
    const out = text(result("k7m2qxAAAAAAAAAAAAAAAA"));
    expect(out).toContain("Get my full report");
    expect(out).toContain("Retake my photo");
    expect(out).not.toContain("We couldn't save your report");
    expect(out).not.toContain("Soft Autumn");
  });

  /** {@link openspec/specs/season-reveal/spec.md#scenario-the-save-failed} */
  it("offers Try again, not Get my full report, for a null report id", () => {
    const out = text(result(null));
    expect(out).toContain("Autumn");
    expect(out).toContain("We couldn't save your report");
    expect(out).toContain("Your season is below, but your full report needs one more try.");
    expect(out).toContain("Try again");
    expect(out).toContain("Retake my photo");
    expect(out).not.toContain("Get my full report");
    // The note sits above the season, as on board 08f.
    expect(out.indexOf("We couldn't save your report")).toBeLessThan(
      out.indexOf("Your season family"),
    );
  });

  it("offers the report to a quiz-only result too", () => {
    const out = text(result("k7m2qxAAAAAAAAAAAAAAAA", "quiz-only"));
    expect(out).toContain("Get my full report");
    expect(out).toContain("Add a photo");
  });
});

describe("Blocked", () => {
  /** {@link openspec/specs/season-reveal/spec.md#scenario-the-route-refuses-the-request} */
  it("asks to open seasonly.me in Safari or Chrome and offers to copy the link, not to try again", () => {
    const out = renderToStaticMarkup(<Blocked />);
    expect(out).toContain(">We couldn’t check this browser</h1>");
    expect(out).toContain(
      "Some in-app browsers block our check. Open seasonly.me in Safari or Chrome to continue.",
    );
    expect(out).toContain(">Copy the link</button>");
    expect(out).toContain("seasonly.me/analyze");
    expect(out).not.toContain("Try again");
  });
});
