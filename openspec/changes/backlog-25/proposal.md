## Why

A person whose face takes up little of the photo is told "No face found", often because the detector missed a face the photo check could have measured, and the tip never says to come closer. Separately, a commit the hook refuses does not say which test failed.

## What Changes

- When the whole photo gives no face, the check looks again in overlapping parts of it before refusing the photo (BL-130). The eval does the same.
- A face that is found but too small gets its own message, "Face too small", which says to come closer. It is a sixth reason on `/how-it-works` and in its FAQ (BL-131).
- A refused agent commit shows the failing gate's own output (BL-129).
- BL-125 is deleted as won't-do.

## Members

| Id     | Title                                                        | Lane   |
| ------ | ------------------------------------------------------------ | ------ |
| BL-129 | A blocked commit does not name the test that failed          | A      |
| BL-130 | The face detector misses faces the photo check could measure | A      |
| BL-131 | A face too small to read is told "No face found"             | C      |
| BL-125 | A late tap can download while the share sheet is pending     | retire |

BL-130 and BL-131 were found in this triage, from a production session on 2026-12-29 with four `no-face` results in a row.

**Parked:**

- BL-51, BL-104: wait for about 50 production photo checks; 38 and 27 so far.
- BL-32 (pre-fill `/analyze` from the plugin): waits for about 20 people through the plugin's link; 2 so far.
- BL-33 (rate-limit `/api/mcp`): waits for signs of abuse. Vercel still refuses to show usage.
- BL-34 (Claude's per-chat "Use"): waits for a re-check in claude.ai in the user's signed-in account.
- BL-13, BL-39, BL-50, BL-102: wait for more labeled people or photos; the eval set has not grown.
- BL-54: waits for 1,000 TikTok followers.

**Base branch:** `origin/main` at 840c01d. BL-130 and BL-131 exist only on this branch.

**Approved test edits** (design.md, Decisions 2 and 4):

- `packages/analysis/src/photo-check/photo-check.test.ts`: "reports no-face for a face half the minimum width", "matches the canvas copy", "has a several-faces tip distinct from the other four", and two link comments
- `evals/metrics.test.ts`: "counts usable photos rejected, by problem", "gives null metrics"
- `apps/web/src/lib/site-content/content.test.tsx`: "names all five reasons a photo is turned back"

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `capture-flow`: a photo with no face at first look is searched in parts; a face too small has its own retake screen.
- `photo-check`: a new problem, `small-face`, with its own tip.
- `site-content`: `/how-it-works` lists the sixth reason.
- `analysis-eval`: the eval repeats the search in parts.
- `spec-workflow`: a refused commit shows the failing gate's output.

## Impact

- `apps/web/src/lib/capture/faces.ts`, `photo.ts`; `packages/analysis/src/photo-check/index.ts`, `tips.ts`; `evals/extract.ts`, `metrics.ts`, `pipeline.ts` (a comment); `apps/web/src/app/(site)/how-it-works/page.tsx`; `scripts/hooks/pre-commit-tests.sh`
- `evals/results.json` is regenerated with the free `pnpm eval:run`. `baseline.json` stays.
- `photo_checked` events gain the `problem` value `small-face`; PostHog insights filtered on `no-face` lose those photos.
- Canvas: board 04g is new and board 17 changed, both approved.
- No dependency, environment variable, migration or paid run
