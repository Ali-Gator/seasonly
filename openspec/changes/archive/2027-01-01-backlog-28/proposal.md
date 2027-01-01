## Why

Five sentences on the site say something the code does not do. `/how-it-works` says nothing is uploaded before the quiz ends and that the background stays on the phone; `/privacy` leaves out Sentry's timings and says a person without a photo leaves only a report; the quiz page answers "Is my result saved?" with "No."; and the analyzing step ticks off work on a photo that was never given.

## What Changes

- The upload note on `/how-it-works` speaks of the photo only (BL-138).
- The Sentry row on `/privacy` names the timings of page loads and taps, the device, the IP address and the location (BL-139). What is collected does not change.
- `/privacy` says that without a photo there is no face crop to store (BL-140).
- The quiz page's "Is my result saved?" says what the analytics keep (BL-141).
- The analyzing step shows its two photo lines only when there is a photo (BL-142).
- The `capture-flow` spec stops saying that nothing at all leaves the browser before the quiz ends. No code follows from it (BL-138).

## Members

| Id     | Title                                                         | Lane |
| ------ | ------------------------------------------------------------- | ---- |
| BL-138 | `/how-it-works` says nothing is uploaded before the quiz ends | B, C |
| BL-139 | `/privacy` leaves out Sentry's timings                        | B, C |
| BL-140 | `/privacy` says a quiz-only person leaves only a report       | B    |
| BL-141 | The quiz page answers "Is my result saved?" with a bare "No." | B, C |
| BL-142 | The analyzing step claims photo work when there is no photo   | B, C |

Selection: no argument. BL-138 was the only open item. Its investigator also read every sentence on the site about the photo, the colors, the answers and the analytics against the code, and found the other four. They were logged in this triage and checked again in the code, and for BL-139 in Sentry, by the planning agent; they had no investigator of their own. Checking Sentry also turned up BL-143 (Sentry's own sends are stored as traces), logged and not in this batch.

**Parked,** their triggers read again on 2027-01-01 without a subagent each, since `backlog-27` triaged them the same day:

- BL-51 (a squint can pass unmeasured): waits for about 50 production photo checks that reach the eye-white step; 42 so far, 0 null (PostHog).
- BL-32 (pre-fill `/analyze` from the plugin): waits for about 20 people through the plugin's link; 2 so far (PostHog).
- BL-33 (rate-limit `/api/mcp`): waits for signs of abuse; about 640 requests in 14 days, p95 71 ms (Sentry, project `seasonly`).
- BL-13, BL-39, BL-50, BL-102: wait for more labeled people or photos. The set has not grown since 2026-10-13.
- BL-54: waits for 1,000 TikTok followers. Not checked.

**Base branch:** `origin/main` at 188f0e3. BL-139 to BL-143 are logged on this branch.

**Approved test edits** (design.md, Decision 1):

- `apps/web/src/lib/site-content/content.test.tsx`: the second assertion of "says the crop is uploaded after the check and the quiz, with no agreement step"

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `site-content`: what the upload note on `/how-it-works` says.
- `legal-pages`: what `/privacy` says Sentry receives, and what is stored without a photo.
- `quiz-page`: the answer to "Is my result saved?".
- `season-reveal`: the step lines of the analyzing step without a photo.
- `capture-flow`: what may leave the browser before the quiz ends.

## Impact

- `apps/web/src/app/(site)/how-it-works/page.tsx`, `apps/web/src/app/(site)/privacy/page.tsx`, `apps/web/src/app/(site)/color-analysis-quiz/page.tsx`, `apps/web/src/app/(flow)/analyze/_reveal/steps.tsx`
- Tests: one approved edit, new cases in four existing files
- Non-requirement text in the permanent `legal-pages` spec
- Canvas: five boards changed and one added, approved
- No dependency, environment variable, migration, event or paid run, and no input of the eval
