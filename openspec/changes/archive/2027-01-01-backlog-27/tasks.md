## 1. Spec deltas

- [x] 1.1 `legal-pages` delta — written in triage

## 2. Fixes — one subagent at a time, serially

- [x] 2.1 BL-137 — a new test in `apps/web/src/app/(site)/legal-pages.test.tsx` that finds the PostHog row and expects it to name the quiz answers, the photo check's outcome, the skin and eye-white colors measured from the photo, the season, the site or link the person came from, the browser, the device and the approximate location worked out from the IP address, the hidden report ids and no email address ({@link openspec/specs/legal-pages/spec.md#scenario-what-posthog-receives}). It fails first. The existing cases are not edited
- [x] 2.2 BL-137 — the PostHog row in `apps/web/src/app/(site)/privacy/page.tsx`, with the copy of design.md word for word, until 2.1 passes; "Last updated" on `/privacy` becomes the ship date, `/terms` keeps its own
- [x] 2.3 BL-137 — the permanent `legal-pages` spec's Behavior text, which archive leaves alone: after the 2026-10-30 entry, one sentence that the user approved the PostHog row on 2027-01-01 (`backlog-27`) and that only `/privacy`'s date moved. Verify the date matches the page
- [x] 2.4 BL-135 — `testTimeout: 30_000` in `vitest.config.ts` and its comment corrected: two of the six database test files start PGlite per test, and a busy machine passed 15 s. `pnpm test:unit` is green with no test file changed
- [x] 2.5 BL-136 — the six waits and the one `test.setTimeout(90_000)` of design.md, "BL-136", in `e2e/analysis-flow.spec.ts`, `e2e/funnel.spec.ts` and `e2e/report-delivery.spec.ts` (existing-test edits, approved: design.md Decision 3). Only the first pass of each loop gets 30 s. Verify: the diff of `e2e/` changes time limits only, and the three files pass locally with no paid key set
- [x] 2.6 BL-104 — in the Behavior section of `openspec/specs/capture-flow/spec.md`, the sentence "The 3 s wait stays fixed until those outcomes show how often it is late (BL-104)" becomes the evidence of design.md and the reason 3 s stays. Verify: no `BL-104` is left in `openspec/specs/`

## 3. Verify, delete, review, archive, ship

- [x] 3.1 `pnpm fix`, `pnpm test`, `pnpm test:eval`. No input of the eval changes, so `results.json` must not be stale; if it is, find out why before `pnpm eval:run`
- [x] 3.2 In the local app, `/privacy` at 375 and 1280 shows the row as on the two "20 Legal page" boards
- [x] 3.3 Delete the bullets BL-34, BL-104, BL-135, BL-136 and BL-137 from `docs/backlog.md`
- [x] 3.4 `/code-review high` in a fresh subagent; fix, log the rest as new BL items
- [x] 3.5 Archive (`/opsx:archive` flow, no Tracker), preflight, push, PR, auto-merge with a merge commit
