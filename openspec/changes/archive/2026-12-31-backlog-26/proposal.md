## Why

Two leftovers of the `backlog-25` review touch what a person is told about their photo. A tiny copy of a good selfie gets advice that cannot work, "come closer", and two people whose faces overlap can be checked as one. A third leaves a test helper able to count a rejected photo as a pass.

## What Changes

- The "Face too small" tip also says what to do when the face already fills the frame: upload the original photo (BL-132).
- In the search in parts, two faces count as one only when their boxes share more than half of the area they cover together. Two people whose faces partly overlap get "More than one face" (BL-133).
- The eval's metrics test helper uses the shared list of problems, and the compiler flags a problem missing from it (BL-134).

## Members

| Id     | Title                                                       | Lane |
| ------ | ----------------------------------------------------------- | ---- |
| BL-132 | A low-resolution close-up is told to come closer            | C    |
| BL-133 | Two overlapping people found only in parts can count as one | A    |
| BL-134 | A metrics test helper does not know `small-face`            | B    |

**Parked,** none of them investigated by a subagent in this triage:

- BL-51, BL-104: wait for about 50 production photo checks; 39 and 28 so far (PostHog, 2026-12-31).
- BL-32 (pre-fill `/analyze` from the plugin): waits for about 20 people through the plugin's link; 2 so far (PostHog, 2026-12-31).
- BL-13, BL-39, BL-50, BL-102: wait for more labeled people or photos.
- BL-33 (rate-limit `/api/mcp`): waits for signs of abuse. Not checked again.
- BL-34 (Claude's per-chat "Use"): waits for a re-check in claude.ai in the user's signed-in account.
- BL-54: waits for 1,000 TikTok followers.

**Found in this triage, not in the batch:** BL-135, database tests time out on a busy machine.

**Base branch:** `origin/main` at 89e4fff.

**Approved test edits** (design.md, Decisions 3 and 4):

- `packages/analysis/src/photo-check/photo-check.test.ts`: "matches the canvas copy"
- `evals/metrics.test.ts`: the helper `photo()` and its import

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `photo-check`: the small-face tip covers a photo that is itself too small.
- `capture-flow`: when two readings from the parts are one face.

## Impact

- `packages/analysis/src/photo-check/tips.ts`; `apps/web/src/lib/capture/faces.ts`; tests in `packages/analysis`, `apps/web/src/lib/capture` and `evals`
- `evals/results.json` is regenerated with the free `pnpm eval:run`, since both source files are in its input hash. No metric should move, and `baseline.json` stays.
- Canvas: the tip on board 04g changed, approved.
- `/how-it-works` shows titles and messages, not tips, so it does not change.
- No dependency, environment variable, migration, event or paid run
