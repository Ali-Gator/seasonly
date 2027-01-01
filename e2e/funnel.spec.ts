/**
 * The funnel's events as PostHog receives them. The E2E server has a test key whose host is the
 * dead 127.0.0.1:9 (playwright.config.ts); here that host is routed, so every capture request is
 * recorded and decoded. The analyze and email routes are answered by `page.route`; the report id
 * is well-formed, so /r/<it> is a real report path and lands on the read-failure page.
 *
 * @see openspec/specs/analytics/spec.md
 */
import path from "node:path";

import { expect, type Page, test } from "@playwright/test";

import { posingAsAPhone, recordPostHog as recordAll } from "./posthog";

const FACE = path.resolve(import.meta.dirname, "fixtures/face.jpg");
const ID = "e2eFunnelReport0000000";
const ADDRESS = "funnel.e2e@example.com";
/** The events the funnel names; others (`$pageleave`, `$autocapture`, …) are not counted. */
const NAMED = new Set([
  "$pageview",
  "photo_checked",
  "quiz_completed",
  "analysis_result",
  "analysis_failed",
  "report_requested",
  "email_submitted",
]);

test.use({ viewport: { width: 390, height: 844 } });
posingAsAPhone();

/** The shared recorder, plus the funnel's named events and a lookup by name. */
async function recordPostHog(page: Page) {
  const recorded = await recordAll(page);
  const { events } = recorded;
  /** The named events in the order they happened, a page view as `$pageview <path>`. */
  const named = () =>
    events
      .filter((e) => NAMED.has(e.event))
      .toSorted((a, b) => (a.timestamp ?? "").localeCompare(b.timestamp ?? ""))
      .map((e) =>
        e.event === "$pageview" ? `$pageview ${String(e.properties.$pathname)}` : e.event,
      );
  const find = (name: string) => events.filter((e) => e.event === name);
  return { ...recorded, named, find };
}

/** The analyze route answers a result with `ID`, a 403 (the bot check), a 500, or never (`hold`). */
async function answerAnalyze(page: Page, answer: "result" | 403 | 500 | "hold") {
  await page.route("**/api/analyze", (route) => {
    if (answer === 403 || answer === 500) return route.fulfill({ status: answer, body: "" });
    if (answer === "hold") return;
    return route.fulfill({
      json: {
        kind: "result",
        reportId: ID,
        season: "soft-autumn",
        agreement: "agree",
        confidence: 0.6,
        photo: "ok",
        text: "personal",
      },
    });
  });
}

async function uploadFace(page: Page) {
  const upload = page.getByLabel("Upload a photo");
  await expect(upload).toBeEnabled();
  await upload.setInputFiles(FACE);
}

async function answerQuiz(page: Page) {
  const answers = ["Green or olive", "Gold", "Tans easily, rarely burns", "Medium or light brown"];
  for (const [i, label] of answers.entries()) {
    // The first question waits for the real face models.
    await expect(page.getByText(`Question ${i + 1} of 4`)).toBeVisible(
      i === 0 ? { timeout: 30_000 } : undefined,
    );
    await page.getByText(label, { exact: true }).click();
  }
  await page.getByRole("button", { name: "See my result" }).click();
}

const POLL = { timeout: 20_000 };

/**
 * {@link openspec/specs/analytics/spec.md#scenario-from-landing-to-the-report}
 * {@link openspec/specs/analytics/spec.md#scenario-a-page-view-of-a-report}
 * {@link openspec/specs/analytics/spec.md#scenario-leaving-the-report-for-the-landing-page}
 * {@link openspec/specs/analytics/spec.md#scenario-a-valid-address}
 * {@link openspec/specs/analytics/spec.md#scenario-after-the-email-step}
 */
test("sends one event per funnel step, from the landing to the report", async ({ page }) => {
  test.setTimeout(90_000);
  const posthog = await recordPostHog(page);
  await answerAnalyze(page, "result");
  await page.route("**/api/reports/*/email", (route) => route.fulfill({ json: { ok: true } }));

  await page.goto("/");
  await page.getByRole("link", { name: "Find my colors" }).click();
  await uploadFace(page);
  await answerQuiz(page);
  await page.getByRole("button", { name: "Get my full report" }).click();
  await page.getByLabel("Where should we send your report?").fill(ADDRESS);
  await page.getByRole("button", { name: "Send my report" }).click();
  await page.waitForURL(`**/r/${ID}`);
  await expect(page.getByRole("heading", { name: "We couldn't open your report" })).toBeVisible();

  // Back to the landing: its page view is queued after every earlier event, so the list is final.
  await page.getByRole("link", { name: "Seasonly" }).click();
  await expect
    .poll(posthog.named, POLL)
    .toEqual([
      "$pageview /",
      "$pageview /analyze",
      "photo_checked",
      "quiz_completed",
      "analysis_result",
      "report_requested",
      "email_submitted",
      "$pageview /r/:id",
      "$pageview /",
    ]);
  expect(posthog.errors).toEqual([]);
  expect(posthog.events.map((e) => e.event)).not.toContain("consent_answered");
  expect(posthog.find("quiz_completed")[0]?.properties).toMatchObject({ quiz_only: false });
  expect(posthog.find("report_requested")[0]?.properties).toMatchObject({ quiz_only: false });
  const [, , report, landing] = posthog.find("$pageview").map((e) => e.properties);
  expect(report?.$current_url).toBe("http://localhost:3100/r/:id");
  expect(landing?.$prev_pageview_pathname).toBe("/r/:id");
  // Nothing PostHog received, flags and config requests included, holds the id or the address.
  const sent = posthog.bodies.join("\n");
  expect(sent).not.toContain(ID);
  expect(sent).not.toContain("funnel.e2e");
  expect(new Set(posthog.events.map((e) => e.properties.distinct_id)).size).toBe(1);
  expect(posthog.events.map((e) => e.event)).not.toContain("$identify");
  expect(posthog.events.map((e) => e.event)).not.toContain("$set");
});

/**
 * {@link openspec/specs/analytics/spec.md#scenario-from-landing-to-the-report}
 * {@link openspec/specs/analytics/spec.md#scenario-back-to-a-step-already-seen}
 * {@link openspec/specs/analytics/spec.md#scenario-a-typo}
 */
test("sends a second report_requested after Back, no refused address and no consent_answered", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const posthog = await recordPostHog(page);
  await answerAnalyze(page, "result");
  await page.route("**/api/reports/*/email", (route) => route.fulfill({ status: 500, body: "" }));

  await page.goto("/analyze");
  await uploadFace(page);
  await answerQuiz(page);
  await page.getByRole("button", { name: "Get my full report" }).click();
  await expect(page.getByRole("heading", { name: "Get your full report" })).toBeVisible();
  await page.goBack();
  await page.getByRole("button", { name: "Get my full report" }).click();
  await expect(page.getByRole("heading", { name: "Get your full report" })).toBeVisible();
  // An address the device refuses, then a send the route fails: neither opens the report.
  const field = page.getByLabel("Where should we send your report?");
  await field.fill("funnel.e2e@");
  await page.getByRole("button", { name: "Send my report" }).click();
  await expect(page.getByText("Enter an email like you@example.com")).toBeVisible();
  await field.fill(ADDRESS);
  await page.getByRole("button", { name: "Send my report" }).click();
  await expect(page.getByText("We couldn't send your report")).toBeVisible();
  await page.getByRole("link", { name: "Seasonly" }).click();

  await expect
    .poll(posthog.named, POLL)
    .toEqual([
      "$pageview /analyze",
      "photo_checked",
      "quiz_completed",
      "analysis_result",
      "report_requested",
      "report_requested",
      "$pageview /",
    ]);
  expect(posthog.events.map((e) => e.event)).not.toContain("consent_answered");
});

/** {@link openspec/specs/analytics/spec.md#requirement-the-flows-events-carry-only-their-outcome} */
test("sends one analysis_failed when the analysis fails", async ({ page }) => {
  test.setTimeout(90_000);
  const posthog = await recordPostHog(page);
  await answerAnalyze(page, 500);

  await page.goto("/analyze");
  await uploadFace(page);
  await answerQuiz(page);
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();

  await expect.poll(posthog.named, POLL).toContain("analysis_failed");
  expect(posthog.find("analysis_failed")).toHaveLength(1);
  expect(posthog.find("analysis_failed")[0]?.properties).toMatchObject({ quiz_only: false });
});

/**
 * {@link openspec/specs/analytics/spec.md#scenario-a-refused-browser}
 * {@link openspec/specs/analytics/spec.md#scenario-a-server-error-is-not-a-refusal}
 */
for (const [status, button, blocked, why] of [
  [403, "Copy the link", true, "when the bot check refuses"],
  [500, "Try again", false, "on a server error"],
] as const) {
  test(`sends one analysis_failed with blocked: ${blocked} ${why}`, async ({ page }) => {
    test.setTimeout(90_000);
    const posthog = await recordPostHog(page);
    await answerAnalyze(page, status);

    await page.goto("/analyze");
    await uploadFace(page);
    await answerQuiz(page);
    await expect(page.getByRole("button", { name: button })).toBeVisible();

    await expect.poll(posthog.named, POLL).toContain("analysis_failed");
    expect(posthog.find("analysis_failed")).toHaveLength(1);
    expect(posthog.find("analysis_failed")[0]?.properties).toMatchObject({
      quiz_only: false,
      blocked,
    });
  });
}

/** {@link openspec/specs/analytics/spec.md#scenario-the-analysis-times-out} */
test("sends one analysis_failed when the analysis times out", async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.install();
  const posthog = await recordPostHog(page);
  await answerAnalyze(page, "hold");

  await page.goto("/analyze");
  await uploadFace(page);
  await answerQuiz(page);
  await expect(page.getByText("Question 4 of 4")).toBeHidden();
  // Past the client's 45 s limit.
  await page.clock.fastForward("00:46");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();

  await expect.poll(posthog.named, POLL).toContain("analysis_failed");
  expect(posthog.find("analysis_failed")).toHaveLength(1);
});

/** {@link openspec/specs/analytics/spec.md#scenario-starting-on-the-camera} */
test("sends one /analyze page view when the landing opens the camera", async ({ page }) => {
  const posthog = await recordPostHog(page);
  await page.goto("/");
  await page.getByRole("link", { name: "Take a selfie", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Take your selfie" })).toBeAttached();
  await expect(page).toHaveURL(/\/analyze$/);
  // Back to the landing: its page view is queued after the flow's, so the list is final.
  await page.getByRole("link", { name: "Seasonly" }).click();
  await expect
    .poll(posthog.named, POLL)
    .toEqual(["$pageview /", "$pageview /analyze", "$pageview /"]);
  expect(posthog.errors).toEqual([]);
  expect(posthog.find("$pageview")[1]?.properties.$current_url).toMatch(/\/analyze\?start=camera$/);
});

/**
 * A visitor whose first page is a report, as from the email link: the id stays out of every
 * request, and no flags request carries the first page's URL.
 *
 * {@link openspec/specs/analytics/spec.md#requirement-no-report-id-reaches-posthog}
 */
test("keeps the id out when a report is the first page", async ({ page }) => {
  const posthog = await recordPostHog(page);
  await page.goto(`/r/${ID}`);
  await expect(page.getByRole("heading", { name: "We couldn't open your report" })).toBeVisible();
  await page.getByRole("link", { name: "Seasonly" }).click();

  await expect.poll(posthog.named, POLL).toEqual(["$pageview /r/:id", "$pageview /"]);
  expect(posthog.bodies.join("\n")).not.toContain(ID);
  expect(posthog.bodies.filter((b) => b.includes("/flags"))).toEqual([]);
});

/** {@link openspec/specs/analytics/spec.md#scenario-back-while-analyzing} */
test("sends no analysis_failed when the person goes Back while analyzing", async ({ page }) => {
  test.setTimeout(90_000);
  const posthog = await recordPostHog(page);
  await answerAnalyze(page, "hold");

  await page.goto("/analyze");
  await uploadFace(page);
  await answerQuiz(page);
  await expect(page.getByText("Question 4 of 4")).toBeHidden();
  await page.goBack();
  await expect(page.getByText("Question 4 of 4")).toBeVisible();
  // The landing's page view is queued after anything Back sent, so its arrival is the sign.
  await page.getByRole("link", { name: "Seasonly" }).click();

  await expect.poll(posthog.named, POLL).toContain("$pageview /");
  expect(posthog.find("analysis_failed")).toEqual([]);
});

/**
 * Reached by the link, not a fresh load, so the page view fires before the flow strips the address.
 *
 * {@link openspec/specs/analytics/spec.md#scenario-from-the-quiz-page-to-the-photo}
 * {@link openspec/specs/analytics/spec.md#scenario-a-result-on-the-quiz-page}
 */
test("counts the quiz page's result, then the hand-off as the /analyze page view", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const posthog = await recordPostHog(page);
  await answerAnalyze(page, "result");

  await page.goto("/color-analysis-quiz");
  await answerQuiz(page);
  await expect(page.getByRole("heading", { name: "Autumn", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Add a selfie for your exact season" }).click();
  await page.waitForURL("**/analyze");
  await uploadFace(page);
  await expect(page.getByRole("button", { name: "Get my full report" })).toBeVisible(POLL);

  await expect
    .poll(posthog.named, POLL)
    .toEqual([
      "$pageview /color-analysis-quiz",
      "$pageview /analyze",
      "photo_checked",
      "analysis_result",
    ]);
  expect(posthog.errors).toEqual([]);
  const handoff = posthog.find("$pageview")[1]?.properties.$current_url;
  expect(handoff).toContain("veins=green&jewelry=gold&sun=tan&hair=medium");
  const [completed] = posthog.find("quiz_page_completed");
  expect(completed?.properties).toMatchObject({ result: "autumn" });
  expect(completed?.properties).not.toHaveProperty("answers");
  expect(posthog.find("quiz_page_completed")).toHaveLength(1);
});
