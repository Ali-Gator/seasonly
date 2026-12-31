## 1. Spec deltas

- [x] 1.1 `photo-check` and `capture-flow` deltas — written in triage

## 2. Fixes — one subagent at a time, serially

- [x] 2.1 BL-133 — failing tests in `apps/web/src/lib/capture/capture.test.ts`, new cases in the `mergeParts` block: two 130 px faces, the second 60 px to the side (IoU 0.37), found in two parts, stay two and `pickFace` says several ({@link openspec/specs/capture-flow/spec.md#scenario-two-people-whose-faces-partly-overlap}); and the same two found in one part. Also a guard that is green from the start: two 130 px readings 12 px apart (IoU 0.83) still count once ({@link openspec/specs/capture-flow/spec.md#scenario-one-face-in-two-parts}); prove it can fail with the limit at 0.9 for one run
- [x] 2.2 BL-133 — the IoU rule and a named constant of 0.5 in `mergeParts`, `apps/web/src/lib/capture/faces.ts`, with a short comment on where 0.5 comes from, and its doc comment ("A face whose center lies in a wider one is that face again") corrected, until 2.1 passes. All existing cases of `capture.test.ts` and `check-image.test.ts` stay green unedited
- [ ] 2.3 BL-132 — in `packages/analysis/src/photo-check/photo-check.test.ts`: the `small-face` tip in "matches the canvas copy" (existing-test edit, approved: design.md Decision 3), and a new case: a 200 px wide photo whose face fills half its width gets `small-face`, and the tip names the original photo ({@link openspec/specs/photo-check/spec.md#scenario-a-close-up-in-a-tiny-photo}). Both fail first
- [ ] 2.4 BL-132 — the tip in `packages/analysis/src/photo-check/tips.ts`, with the copy of design.md word for word, until 2.3 passes
- [ ] 2.5 BL-134 — a new case in `evals/metrics.test.ts` that passes `small-face` through `photo()` beside a photo that passes, and expects a false-reject rate of 0.5 with 1 under `small-face` ({@link openspec/specs/analysis-eval/spec.md#requirement-the-photo-check-is-measured-both-ways}). It fails first
- [ ] 2.6 BL-134 — `PROBLEMS.includes(got as Problem)` in `photo()` and `PROBLEMS` in the import (existing-test edit, approved: design.md Decision 4), exactly that form, until 2.5 passes. Prove the guard once: with `small-face` taken out of `PROBLEMS`, `pnpm typecheck` fails at that line; put it back

## 3. Verify, delete, review, archive, ship

- [ ] 3.1 `pnpm fix`, `pnpm test`
- [ ] 3.2 `pnpm test:eval`, once 2.2 and 2.4 are both in; when it says `results.json is stale`, run `pnpm eval:run` (free; it extracts all 180 photos again), commit `evals/results.json`, re-run. Only the input hash should change. If any metric or photo row moves, stop and find out why; `baseline.json` is not lowered
- [ ] 3.3 In the local app, upload a selfie scaled to about 200 px wide whose face fills half the width: "Face too small" shows with the new tip, as on board 04g
- [ ] 3.4 Update the permanent spec's non-requirement text, which archive leaves alone: `capture-flow` Behavior, the `mergeParts` bullet ("drops one whose center lies in a wider kept one") gets the shared-area rule, its limit and why
- [ ] 3.5 Delete the shipped bullets BL-132, BL-133, BL-134 from `docs/backlog.md`
- [ ] 3.6 `/code-review high` in a fresh subagent; fix, log the rest as new BL items
- [ ] 3.7 Archive (`/opsx:archive` flow, no Tracker), preflight, push, PR, auto-merge with a merge commit
