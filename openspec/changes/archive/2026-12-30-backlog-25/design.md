## Lanes

| Id     | Lane   | Why                                                                        |
| ------ | ------ | -------------------------------------------------------------------------- |
| BL-129 | A      | One redirect on four lines; no existing test changes                       |
| BL-130 | A      | Reproduced and measured; no existing test, ratchet or screen changes       |
| BL-131 | C      | New visible copy and a new screen; also edits existing tests               |
| BL-125 | retire | The share sheet covers the page, so nothing behind it can be tapped (user) |
| BL-51  | D      | 38 of about 50 production checks, 0 null                                   |
| BL-104 | D      | 27 of about 50 production passes with an outline outcome, all `made`       |
| BL-32  | D      | 2 of about 20 people through the plugin's link                             |
| BL-33  | D      | Needs production usage; Vercel answered 403 again on 2026-12-30            |
| BL-34  | D      | Needs a run in claude.ai in the user's signed-in account                   |

BL-13, BL-39, BL-50, BL-102 (no new labeled photos) and BL-54 (followers) were not investigated. BL-129, BL-130 and BL-131 had an investigator each. PostHog counts decided BL-32, BL-51 and BL-104.

## Members

### BL-129: show the failing gate

In `scripts/hooks/pre-commit-tests.sh`, the four gate lines change `2>&1` to `>&2`. The harness gives the agent only stderr when a hook exits 2, and eslint, tsc and vitest print their failures to stdout, so dropping the redirect is not enough.

- **No capture, no tail.** A pipe could end the hook with 141, which lets the commit through. The investigator ran a prototype: exit 2 for each failing gate, for a stub that exits 141 or 127, and with 2.3 MB of output; exit 0 when all pass. One failing test prints about 1 KB, 40 failing files about 23 KB.
- **No existing test changes.** The unedited test file passed against the prototype. The new case brings its own stub `pnpm`.
- **The flake stays unnamed.** The blocked run on 2026-12-29 took about 165 s against about 105 s for the retry. All 1234 tests passed twice in this triage. After this fix the next one names itself.

### BL-130: look again in parts

MediaPipe scales the whole frame to a small fixed size, so a face's share of the frame decides whether it is found. At 1280 px, misses stop only at a width of about 180 px, while `MIN_FACE_WIDTH` is 120.

**Measured in triage** on the 34 eval people, in 2 frame shapes and 3 positions, 204 cases per width, with the installed MediaPipe on this Mac:

| Face width | No face on the whole frame | Still none after 4 parts |
| ---------- | -------------------------- | ------------------------ |
| 122 px     | 65                         | 5                        |
| 130 px     | 37                         | 0                        |
| 140 px     | 11                         | 0                        |
| 160 px     | 3                          | 0                        |
| 180 px     | 0                          | not run                  |

**The rules,** as pure functions and constants beside `pickFace` in `apps/web/src/lib/capture/faces.ts`:

- **When:** the first look gives no face and the longer side is over 800 px. In 600 × 800 frames the first look found a 122 px face in 34 of 34.
- **Parts:** 800 × 800, pinned to the frame's edges. That is 2 × 2 for 960 × 1280, 1280 × 960 and 1280 × 1280, and two when the short side is at most 800. They overlap by at least 320 px, so a face up to about 230 px wide lies whole in one.
- **Certainty:** `minFaceDetectionConfidence` 0.7 instead of the default 0.5. On 298 frames with the face painted over, or only the body below it, 0.5 took three hands for a face of 120 px or more, and one passed the photo check. 0.7 took none, and still found 47 of 47 missed faces.
- **Merge:** run every part. Map the faces to the frame. Drop a face whose box crosses a part's edge inside the frame; keep one that crosses the frame's own edge, so the core's rule for a cut-off face still fires. Drop a face whose center lies in a wider kept one. Keep the two widest, and pass them to `pickFace`.

**In `photo.ts`,** `checkImage` sets the confidence with `setOptions` on the same landmarker, detects in each part and restores 0.5 in a `finally`, with no `await` between, so an overlapping check never sees 0.7. `faceCount` comes from the merged list.

**In `evals/extract.ts`,** the page splits "detect" from "segment", and Node computes the parts and merges the faces with the same functions, as it already does for `cropBox`. The search runs before the hair step. `EXTRACTOR_VERSION` also hashes the source of `faces.ts`, as it already hashes `extract.ts`: the cache holds the merged faces, so an edit to any rule there would otherwise reuse old output. The comment on `Extraction.faces` in `evals/pipeline.ts` changes with it.

**Open point.** Of 422 crops of part of a face, two of eyes and nose alone newly passed at 0.5. They were not run again at 0.7.

**Accuracy.** Landmarks read through a part are closer to the same face at full size than those of the whole frame: median distance 0.67 % of the face width against 1.08 %, 904 cases.

**The eval,** computed with the real metrics code:

| Photo | Set     | Expected      | Now     | After                                         |
| ----- | ------- | ------------- | ------- | --------------------------------------------- |
| p05/4 | tuning  | several-faces | no-face | tint                                          |
| p18/3 | holdout | pass          | no-face | pass, `deep-autumn` against label soft-summer |
| p19/3 | tuning  | pass          | no-face | tint                                          |
| p31/5 | holdout | no-face       | no-face | no-face                                       |

The four ratcheted tuning metrics are unchanged, so `baseline.json` stays. The holdout, reported only, moves: false-reject rate 0.2941 to 0.2647, catch rate 0.8611 to 0.8667, agreement 0.55 to 0.5396, because p18/3 now counts. The painted-over frames that set 0.7 were made from eval photos and may include holdout people; the labels were not used.

**Time.** At most four more looks, only for a photo that would be refused: 18 to 20 ms on this Mac, about 104 ms with the CPU slowed 6 times. Not measured on an iPhone. `checkImage` has no time limit to exceed.

**Not chosen:**

- **A second whole-frame look with less certainty** (0.3, 0.2, 0.1): it found 9 to 14 of 65 at 122 px.
- **640 px parts:** six looks instead of four, and slightly worse at 122 px.
- **A lower `MIN_FACE_WIDTH`:** it is tied to measurable eye whites, and does not help a face that is never found.

### BL-131: "Face too small"

- **Core:** `PhotoProblem` gains `small-face`. In `checkPhoto`, a face outside the image stays `no-face` and is tested first; then a face under `MIN_FACE_WIDTH` is `small-face`; then missing traits are `no-face`. `RETAKE_TIPS` gains the approved copy, icon `camera`.
- **Eval:** `PROBLEMS` in `evals/metrics.ts` gains `small-face`. **The compiler does not catch it if this is forgotten**, and the count turns into NaN. `EXPECTS` in `evals/manifest.ts` stays, since no photo is labeled for it. One photo changes: `p14/6`, 108 px wide, expected `several-faces`, goes from `no-face` to `small-face`.
- **Site:** `/how-it-works` lists it after `no-face`, the FAQ answer names it, and the comment that says "five rejections" is corrected. The GPT-alternative page's prose ("a missing face") stays: it does not claim a full list.
- **Nothing else changes.** The retake screen and the flow state take any `RetakeReason`. The vision call and `/api/analyze` never report it. A photo that cannot be decoded still shows "No face found", as before.
- **Reach,** measured with the parts and the certainty of BL-130, one photo of each of the 34 eval people on a 960 × 1280 frame: a face is found for all 34 at 100 and 115 px, for 28 at 80 px and for none at 60 px. The new message covers faces from about 80 to 120 px. A smaller one still gets "No face found".
- **Order:** after BL-130. On its own it would have changed nothing for any production photo so far, since the detector found no face in those.

**Corrections to the bullets.** What the four refused photos of 2026-12-29 showed is not known. They had a face count of 0, so BL-131 alone would not have helped; BL-130 may have.

### BL-125: dropped

The iOS share sheet opens over both buttons, so the second tap cannot reach them (the user, on an iPhone, 2026-12-30). Delete the bullet; no code changes.

## Design

**BL-131, MVP canvas version 84** (1798617443-74db), drawn in place by the agent:

- New board "04g Bad photo · face too small" (`BadSmallFace.dc.html`), 375, light, as the other retake boards. The flow is one phone column at every width, so it has no 1280 board.
- Board "17 /how-it-works" (`HowItWorks.dc.html`): "Face too small" after "No face found", and the FAQ answer to "Why was my photo rejected?".

The copy:

- **Title:** Face too small
- **Message:** Your face is too small in this photo to read your colors.
- **Tip:** Come closer, so your face fills about half the width of the frame. Head and shoulders is enough.
- **Icon:** `camera`

**Approved:** Oleg, 2026-12-30

## Decisions

### Decision 1: BL-131, a message of its own or a reworded tip

- **Options:** a sixth reason with its own title; reword the "No face found" tip; not now.
- **Trade-off:** its own message is true and gives a clear fix, and costs a screen and test edits. The reworded tip is one edit, but the title stays wrong, and "come closer" is bad advice for a cut-off face.
- **Recommendation:** its own message.
- **Answer:** the new message, in the wording above (user, 2026-12-30).

### Decision 2: BL-131, editing six existing tests

- **What changes:** each one pins the old list of five reasons, or the old answer for a small face.
  - `packages/analysis/src/photo-check/photo-check.test.ts`: "reports no-face for a face half the minimum width" expects `small-face`, and its name follows; "matches the canvas copy" gains the new tip; "has a several-faces tip distinct from the other four" gains `small-face` in its list of keys and becomes "the other five".
  - `evals/metrics.test.ts`: "counts usable photos rejected, by problem" and "gives null metrics" gain `"small-face": 0`.
  - `apps/web/src/lib/site-content/content.test.tsx`: "names all five reasons a photo is turned back" gains "Face too small" and becomes "all six".
- **Options:** approve; do not edit, and then the message cannot ship.
- **Recommendation:** approve. No check is dropped.
- **Answer:** approve all six (user, 2026-12-30).

### Decision 3: BL-131, who draws the boards

- **Options:** the agent edits the canvas in place; the user draws.
- **Recommendation:** the agent.
- **Answer:** the agent draws (user, 2026-12-30).

### Decision 4: BL-131, two link comments

- **What changes:** two requirements in `photo-check` are renamed, since "four problems" and "reported as no face" are no longer true. The comments in `photo-check.test.ts` above "one problem at most" and "no face" point at the new names.
- **Options:** rename and update the links; keep the old names.
- **Recommendation:** rename.
- **When:** in task 2.8, not in triage. The citation gate reads the delta, so a rename there breaks the two links until the comments change, and triage edits no tests. Until then the delta carries the old headings over the new text. The block to add at the top of `specs/photo-check/spec.md`, with the two `MODIFIED` headings changed to the new names:

  ```markdown
  ## RENAMED Requirements

  - FROM: `### Requirement: The check reports at most one of four problems`
  - TO: `### Requirement: The check reports at most one problem`
  - FROM: `### Requirement: A missing, small or cut-off face is reported as no face`
  - TO: `### Requirement: A missing, cut-off or small face is turned back`
  ```

- **Answer:** approve the two comment edits (user, 2026-12-30).

### Decision 5: BL-125, keep or drop

- **Answer:** drop it (user, 2026-12-30).

### Decision 6: BL-129 and BL-130, how to fix them

- **Answer:** `>&2` on the four gates, and four 800 px parts at 0.7. Technical choices, made in triage (2026-12-30); the reasons are above.
