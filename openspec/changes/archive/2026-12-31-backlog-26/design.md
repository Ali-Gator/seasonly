## Context

Three leftovers of the `backlog-25` review, each with its own read-only investigator. Why: proposal.md. Counts from PostHog decided BL-32, BL-51 and BL-104; the other gated and deferred items were not checked again.

| Id                          | Lane | Why                                                                      |
| --------------------------- | ---- | ------------------------------------------------------------------------ |
| BL-132                      | C    | the tip must equal the canvas, so the wording is a design; one test edit |
| BL-133                      | A    | a technical limit, measured in triage; no existing test changes          |
| BL-134                      | B    | its fix is an edit to an existing test helper                            |
| BL-32, BL-51, BL-104        | D    | 2 of about 20 people, 39 and 28 of about 50 photo checks                 |
| BL-13, BL-39, BL-50, BL-102 | D    | need more labeled people or photos                                       |
| BL-33, BL-34, BL-54         | D    | abuse, a re-check in the user's claude.ai, 1,000 TikTok followers        |

## Members

### BL-132: the small-face tip covers a tiny photo

`RETAKE_TIPS["small-face"].tip` in `packages/analysis/src/photo-check/tips.ts` takes the copy under "Design". Title, message, icon and the problem itself stay, so no event, eval list or page changes.

- **Who hits it.** Only the image width matters, in portrait and landscape. Under 240 px wide, a face at half the width is under `MIN_FACE_WIDTH` (120). Between 120 and 240 px a closer face can still pass; under 120 none can.
- **Uploads, in practice.** The camera asks for no size, and browsers are understood to give about 640 × 480 by default. That is not guaranteed by the code.
- **Reach is unknown and probably small.** The narrowest of the 180 eval photos is 471 px, and `photo_checked` does not carry the image width.

### BL-133: one face or two, by shared area

In `mergeParts`, `apps/web/src/lib/capture/faces.ts`, a face is a repeat of a kept one when the intersection of their boxes over their union (IoU) is above **0.5**, in place of "its center lies in the kept box". Everything else stays: the drop at a part's inner edge, widest first, the two widest kept.

**Measured in triage** with the installed MediaPipe in headless Chromium on this Mac, with the repo's own `searchParts` and `mergeParts`: first look at 0.5, parts at 0.7.

The same face read in two parts, IoU of the two boxes:

| Source                                                       | Pairs | Lowest | Lowest 1 % | Median |
| ------------------------------------------------------------ | ----- | ------ | ---------- | ------ |
| The 180 eval photos, search forced                           | 182   | 0.826  | 0.948      | 0.988  |
| Composed, 26 tuning people                                   | 8,576 | 0.36   | 0.874      | 0.977  |
| The same, narrower reading at least 120 px                   | 6,715 | 0.685  | 0.898      | 0.978  |
| Composed, 8 holdout people, narrower reading at least 120 px | 1,939 | 0.878  | 0.911      | 0.979  |

"Composed" is one real photo scaled to a face of 110 to 220 px on a gray 960 × 1280 or 1280 × 960 frame, half of them within 25 px of a part's inner edge and half tilted.

Two people: 99 pairs in 17 real photos share at most 0.015, so no eval photo shows the bug. In 7,944 frames with one real head pasted partly over another it does. For the pairs today's rule wrongly merges, the median IoU is 0.25 and the 95th percentile 0.64.

The rules, judged through `pickFace`:

| Rule           | Two people taken for one, first look empty (of 347) | The same, all frames (of 3,564) | One person taken for several (of 5,904) |
| -------------- | --------------------------------------------------- | ------------------------------- | --------------------------------------- |
| center (today) | 59                                                  | 383                             | 1                                       |
| IoU > 0.4      | 15                                                  | 99                              | 1                                       |
| **IoU > 0.5**  | **13**                                              | **64**                          | **1**                                   |
| IoU > 0.6      | 8                                                   | 40                              | 1                                       |
| IoU > 0.7      | 4                                                   | 27                              | 2                                       |
| IoU > 0.8      | 3                                                   | 15                              | 6                                       |

- **Why 0.5.** Turning back a good selfie is the worse error, and 0.5 leaves room under the lowest same-face pair that counts, 0.685. At 0.6 a few more pairs are caught with less room. From about 0.83 eval photo p19/3 would become `several-faces`.
- **A small reading inside a large one** can share as little as 0.26. Every one under 0.68 was narrower than 120 px, so `pickFace` ignores it. The only trace is `face_count` 2 for one person, in 3 of 5,904 frames against 1 today.
- **Not chosen:** IoU > 0.5 or the smaller box at least 90 % inside the wider. It saved no one-person photo and missed 76 pairs against 64.
- **What stays wrong.** When one face covers about half of the other, the two boxes nearly coincide and still count as one: 13 of 347. The spec promises the limit, not that every pair is told apart.
- **Limits of the evidence.** The overlapping pairs are pasted, so the table compares rules and is not a rate in production. Tuning and holdout figures came from one run, so the holdout was not a blind check.

**The eval.** Only four of the 180 photos have an empty first look, and limits from 0.3 to 0.8 gave the same merged faces on all four.

### BL-134: the helper uses the shared list

In `evals/metrics.test.ts`, `photo()` becomes `const passed = !PROBLEMS.includes(got as Problem);`, with `PROBLEMS` in the import from `./metrics.ts`.

- **The exact form matters.** `PROBLEMS` is an `as const` tuple, so `includes` accepts only its members. If a problem is missing from it, this line stops compiling (TS2345), and CI's typecheck covers `evals/`. `PROBLEMS.some((p) => p === got)` compiles either way and would hide the gap.
- **`evals/metrics.ts` is not touched.** A guard there would do the same and cost nothing more now, but the helper's line is enough.
- **No spec delta.** No behavior changes. The new test cites a scenario that exists.

**Corrections to the bullets**

- BL-133: 0.94 "for one face in two parts" is the unit test's made-up pair, not a real reading. Real ones go down to 0.826.
- BL-132: no canvas board of its own is needed; the wording fits the existing one.

## Design

**BL-132, MVP canvas version 86** (1798706437-0f43), edited in place by the agent: board "04g Bad photo · face too small" (`BadSmallFace.dc.html`), 375, light, the retake tip only.

- **Tip:** Come closer, so your face fills about half the width of the frame. If it already does, this copy is too small: upload the original photo.

It replaces "Head and shoulders is enough."

**Approved:** Oleg, 2026-12-31, through the wording in Decision 1

## Decisions

### Decision 1: BL-132, what a low-resolution close-up is told

- **Options:**
  - Reword the tip of the existing `small-face` screen: "Come closer, so your face fills about half the width of the frame. If it already does, this copy is too small: upload the original photo." It replaces "Head and shoulders is enough."
  - A problem of its own for an image under 240 px wide, with its own title and screen, a seventh reason on `/how-it-works`, and six existing-test edits.
  - Drop the item.
- **Trade-off:** the reworded tip is one line and stays true for both cases, but everyone who stood too far away reads the extra sentence. A problem of its own gives each person only their fix, at the cost of a screen for a case nobody is known to have hit. Dropping it leaves advice that cannot work for a thumbnail.
- **Recommendation:** reword the tip.
- **Answer:** reword the tip, in the wording above (user, 2026-12-31).

### Decision 2: BL-132, who edits the canvas

- **Options:** the agent changes the tip on board 04g in place; the user does.
- **Recommendation:** the agent.
- **Answer:** the agent edits it (user, 2026-12-31).

### Decision 3: BL-132, editing an existing test

- **What changes:** `packages/analysis/src/photo-check/photo-check.test.ts`, "matches the canvas copy": the `small-face` tip in the expected list. It pins the old wording, which the fix changes on purpose.
- **Options:** approve; do not edit, and then the wording cannot ship.
- **Recommendation:** approve.
- **Answer:** approve (user, 2026-12-31).

### Decision 4: BL-134, editing an existing test helper

- **What changes:** `evals/metrics.test.ts`, the helper `photo()`: its hand-written list of problems becomes `PROBLEMS.includes(got as Problem)`, and `PROBLEMS` joins the import. No assertion and no test name changes.
- **Options:** approve; leave it, and the next test that uses `small-face` counts a rejected photo as a pass.
- **Recommendation:** approve.
- **Answer:** approve (user, 2026-12-31).

### Decision 5: BL-133, the rule and its limit

- **Answer:** IoU above 0.5, alone. A technical choice, made in triage (2026-12-31); the measurements are above.
