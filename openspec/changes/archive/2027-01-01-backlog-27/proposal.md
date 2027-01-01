## Why

`/privacy` tells people less about PostHog than PostHog receives: it says "anonymous steps", while the quiz answers, the photo check's outcome, the skin and eye-white colors measured from the photo, the season, the site they came from, the device and the approximate location go there too. Two test limits are also too short for a busy machine or a slow download, and two watch items have their answer.

## What Changes

- The PostHog row on `/privacy` names what PostHog receives, and the page's date moves (BL-137). What is collected does not change.
- The unit tests' limit goes from 15 to 30 seconds (BL-135).
- The end-to-end tests that wait for the real face models get 30 seconds in place of 5 (BL-136).
- The 3-second wait for the person outline stays, and the spec records why (BL-104).
- The item about Claude's per-chat "Use" button is deleted: the re-check passed (BL-34).

## Members

| Id     | Title                                               | Lane   |
| ------ | --------------------------------------------------- | ------ |
| BL-137 | `/privacy` leaves out much of what PostHog receives | B, C   |
| BL-135 | Database tests time out on a busy machine           | A      |
| BL-136 | E2e tests give real models 5 s to load              | B      |
| BL-104 | Tune the 3 s person-segmenter wait                  | B      |
| BL-34  | Claude calls the plugin only after a per-chat "Use" | retire |

Three are fixes: BL-137, BL-135 and BL-136. BL-104 closes with a note in the spec, and BL-34 is a deletion.

**Parked:**

- BL-32 (pre-fill `/analyze` from the plugin): waits for about 20 people through the plugin's link; 2 so far (PostHog, 2027-01-01).
- BL-33 (rate-limit `/api/mcp`): waits for signs of abuse. None on 2027-01-01 (Sentry).
- BL-51 (a squint can pass unmeasured): waits for about 50 production photo checks that reach the eye-white step; about 40 so far.
- BL-13, BL-39, BL-50, BL-102: wait for more labeled people or photos. The set has not grown since 2026-10-13.
- BL-54: waits for 1,000 TikTok followers.

**Base branch:** `origin/main` at 726895a.

**Approved test edits** (design.md, Decision 3), all of them time limits, no assertion:

- `e2e/analysis-flow.spec.ts`: lines 60, 118, 136 and 336, and the limit of the test at line 82
- `e2e/funnel.spec.ts`: line 76
- `e2e/report-delivery.spec.ts`: line 43

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `legal-pages`: what `/privacy` says PostHog receives.

## Impact

- `apps/web/src/app/(site)/privacy/page.tsx` and a new test beside it; `vitest.config.ts`; three files in `e2e/`
- Non-requirement text in the permanent `legal-pages` and `capture-flow` specs
- Canvas: the PostHog row on both legal boards changed, approved.
- No dependency, environment variable, migration, event or paid run, and no input of the eval
