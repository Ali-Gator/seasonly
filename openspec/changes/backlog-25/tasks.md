## 1. Spec deltas

- [x] 1.1 `spec-workflow`, `photo-check`, `site-content`, `capture-flow`, `analysis-eval` deltas — written in triage

## 2. Fixes — one subagent at a time, serially

Tasks 2.8 to 2.11 go to one subagent and land in one commit, the rename included: `content.test.tsx` expects every retake tip's title on `/how-it-works`, so the suite is red between 2.9 and 2.11 and the hook would refuse a commit there.

- [x] 2.1 BL-129 — failing test in `scripts/__tests__/hook-precommit-unit-gate.test.ts`: with a stub `pnpm` of its own that prints one line to stdout and one to stderr and then fails, stderr holds both lines and the status is 2, once for each of the four gates ({@link openspec/specs/spec-workflow/spec.md#scenario-a-refusal-names-what-failed}). A new case only; `installStubPnpm` stays as it is
- [x] 2.2 BL-129 — `>&2` in place of `2>&1` on the four gate lines of `scripts/hooks/pre-commit-tests.sh`, until 2.1 passes and the four existing cases stay green unedited
- [x] 2.3 BL-130 — failing tests in `apps/web/src/lib/capture/capture.test.ts` for the pure functions: the parts of a portrait, a landscape and a square frame, of one with a short side of at most 800, and none for a longer side of at most 800 ({@link openspec/specs/capture-flow/spec.md#scenario-a-photo-too-small-to-search}); every 230 × 320 box lies whole in some part ({@link openspec/specs/capture-flow/spec.md#requirement-a-photo-with-no-face-at-first-look-is-searched-in-parts}); mapping to the frame; one face in two parts ({@link openspec/specs/capture-flow/spec.md#scenario-one-face-in-two-parts}); a face cut by a part's edge ({@link openspec/specs/capture-flow/spec.md#scenario-a-face-cut-by-the-edge-of-a-part}) and by the photo's edge ({@link openspec/specs/capture-flow/spec.md#scenario-a-face-cut-by-the-edge-of-the-photo}); two people ({@link openspec/specs/capture-flow/spec.md#scenario-two-people-found-only-in-parts}); a small bystander beside a larger face
- [x] 2.4 BL-130 — the functions and constants in `apps/web/src/lib/capture/faces.ts`, as design.md says, until 2.3 passes
- [x] 2.5 BL-130 — failing tests of `checkImage` in a new `apps/web/src/lib/capture/check-image.test.ts`, with a fake landmarker and a canvas stub: one look when the first finds a face ({@link openspec/specs/capture-flow/spec.md#scenario-a-face-at-first-look}); a face found in a part is checked at its place in the photo ({@link openspec/specs/capture-flow/spec.md#scenario-a-small-face-in-a-large-photo}); five looks and `no-face` with a count of 0 when none does ({@link openspec/specs/capture-flow/spec.md#scenario-no-face-in-any-part}); the parts are searched at 0.7, and 0.5 is restored, also when a look throws
- [x] 2.6 BL-130 — the search in `checkImage`, `apps/web/src/lib/capture/photo.ts`, until 2.5 passes and `photo.test.ts` stays green unedited
- [x] 2.7 BL-130 — the same search in `evals/extract.ts`, before the hair step, driven from Node with the functions of `faces.ts`; the source of `faces.ts` in the hash of `EXTRACTOR_VERSION` ({@link openspec/specs/analysis-eval/spec.md#scenario-the-rules-for-searching-in-parts-change}); the comment on `Extraction.faces` in `evals/pipeline.ts`. Proven by 3.2
- [ ] 2.8 BL-131 — rename the two requirements in this change's `photo-check` delta with the block in design.md, Decision 4, in the same commit as the link comments; `openspec validate --changes` stays green. In `packages/analysis/src/photo-check/photo-check.test.ts`, the three approved edits and the two link comments (existing-test edits, approved: design.md Decisions 2 and 4), and new cases: a face both small and cut off is `no-face` ({@link openspec/specs/photo-check/spec.md#scenario-a-small-face-partly-out-of-frame}); the small-face tip ({@link openspec/specs/photo-check/spec.md#scenario-the-small-face-tip-says-to-come-closer}). They fail first
- [ ] 2.9 BL-131 — `small-face` in `packages/analysis/src/photo-check/index.ts` and its tip in `tips.ts`, with the copy of design.md word for word, until 2.8 passes. Correct the header comment of `tips.ts` if it counts the reasons
- [ ] 2.10 BL-131 — in `evals/metrics.test.ts`, the two approved edits (existing-test edits, approved: design.md Decision 2); then `small-face` in `PROBLEMS`, `evals/metrics.ts`
- [ ] 2.11 BL-131 — in `apps/web/src/lib/site-content/content.test.tsx`, the approved edit (design.md Decision 2) and a new case for the list and the FAQ answer ({@link openspec/specs/site-content/spec.md#scenario-a-face-too-small-is-a-rejection-too}); then the list, the FAQ answer and the comment in `apps/web/src/app/(site)/how-it-works/page.tsx`
- [ ] 2.12 BL-131 — a new case in `check-image.test.ts`: a photo whose only face is under the minimum width comes back as `small-face` ({@link openspec/specs/capture-flow/spec.md#scenario-a-photo-taken-from-too-far-away}), and in `apps/web/src/app/(flow)/analyze/flow-state.test.ts` a new case: the flow shows the retake step with that problem. Both may be green at once; prove each can fail for one run

## 3. Verify, delete, review, archive, ship

- [ ] 3.1 `pnpm fix`, `pnpm test`
- [ ] 3.2 `pnpm test:eval`; when it says `results.json is stale`, run `pnpm eval:run` (free; it extracts all 180 photos again), commit `evals/results.json`, re-run. Check the outcome against design.md: p05/4, p18/3 and p19/3 as in the table, p31/5 still `no-face`, p14/6 `small-face`, the four ratcheted metrics unchanged. A ratchet that got worse stops the batch: `baseline.json` is not lowered
- [ ] 3.3 In the local app, upload a photo with one small face on a 960 × 1280 frame, about 130 px wide, and one about 100 px wide: the first goes on to the quiz or to a light check, the second shows "Face too small" as on board 04g
- [ ] 3.4 Delete the shipped bullets BL-129, BL-130, BL-131 and the dropped BL-125 from `docs/backlog.md`
- [ ] 3.5 `/code-review high` in a fresh subagent; fix, log the rest as new BL items
- [ ] 3.6 Update the permanent specs' non-requirement text, which archive leaves alone:
  - `photo-check`: Purpose, the `PhotoProblem` type, Behavior step 3
  - `capture-flow`: Behavior, the search in parts with its size and certainty and why; the edge case on a face narrower than the minimum
  - `analysis-eval`: Behavior, the extraction step and what the cache key holds
- [ ] 3.7 Archive (`/opsx:archive` flow, no Tracker), preflight, push, PR, auto-merge with a merge commit. In the PR, name BL-125 as dropped, name the holdout's move, and ask the user to try one half-body photo on an iPhone after the deploy
