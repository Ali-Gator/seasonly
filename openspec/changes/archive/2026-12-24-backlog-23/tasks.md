## 1. Spec deltas

- [x] 1.1 `site-content`, `report-page`, `analytics`, `palette-image`, `analysis-eval` deltas — written in triage

## 2. Fixes — one subagent at a time, serially

- [x] 2.1 BL-121 — failing test in `apps/web/src/lib/site-content/save-palette.dom.test.tsx`: a share that never settles, then a tap past 2 s by a mocked `Date.now`, shares again ({@link openspec/specs/site-content/spec.md#scenario-a-share-that-never-reports-back}). In `apps/web/src/lib/report/share.test.ts`, for `shareGate`: a second call within 2 s is ignored ({@link openspec/specs/site-content/spec.md#scenario-a-double-tap-on-the-save-link}), a settled share frees it at once, and a first share that settles late does not release a newer one ({@link openspec/specs/site-content/spec.md#requirement-a-season-page-offers-its-palette-image-to-save}). New cases only; edit no existing one
- [x] 2.2 BL-121 — `shareGate` in `apps/web/src/lib/report/share.ts`, used in `apps/web/src/lib/site-content/save-palette.tsx` in place of the `sharing` ref, until 2.1 passes and every existing case stays green unedited.
- [x] 2.3 BL-122 — failing tests in `apps/web/src/lib/report/actions.dom.test.tsx`, with a share that rejects a second call with `InvalidStateError` while the first is pending: Save tapped twice, then the sheet closed ({@link openspec/specs/report-page/spec.md#scenario-a-double-tap-then-a-closed-sheet}); Save after a share that never settles ({@link openspec/specs/report-page/spec.md#scenario-a-save-that-never-reports-back}); Share tapped twice ({@link openspec/specs/report-page/spec.md#scenario-a-double-tap-on-share-my-season}, {@link openspec/specs/analytics/spec.md#scenario-a-double-tap-sends-one-event}). Confirm each is red first
- [x] 2.4 BL-122 — the gate in `apps/web/src/lib/report/actions.tsx`, after `await fileFor(...)`, until 2.3 passes
- [x] 2.5 BL-119 — failing test in `apps/web/src/lib/palette-image/palette-image.test.ts`, through `GET` for all 12 seasons: at most 130,000 bytes, and each of the 30 hexes covers a chip-sized count of pixels ({@link openspec/specs/palette-image/spec.md#scenario-a-light-image-with-exact-colors}). Add `sharp` to `apps/web` first, at the lockfile's 0.35.5
- [x] 2.6 BL-119 — re-encode in `apps/web/src/app/images/palette/[season]/route.tsx`, until 2.5 passes. In `pnpm build` output confirm the 12 images are still prerendered, and compare the response headers with today's
- [x] 2.7 BL-49 — failing tests in a new `scripts/__tests__/eval-drift.test.ts` ({@link openspec/specs/analysis-eval/spec.md#scenario-the-fresh-run-agrees}, {@link openspec/specs/analysis-eval/spec.md#scenario-a-ratcheted-metric-moved}, {@link openspec/specs/analysis-eval/spec.md#scenario-only-the-holdout-moved}), and a metric missing from one side
- [x] 2.8 BL-49 — `scripts/eval-drift.ts`, until 2.7 passes; then `.github/workflows/eval-weekly.yml` (no extraction cache, the script as the compare step, the header comment) and `evals/README.md`, "What CI runs". Edit no `evals/*.ts`. Run the script by hand on `evals/results.json` against itself (exit 0) and against a copy with agreement changed (exit 1)

## 3. Verify, delete, review, archive, ship

- [x] 3.1 `pnpm fix`, `pnpm test`, `pnpm test:eval`; only if it says `results.json is stale`, run `pnpm eval:run`, commit `evals/results.json`, re-run
- [x] 3.2 Delete the shipped bullets BL-121, BL-122, BL-119, BL-49 and the dropped BL-04, BL-28 from `docs/backlog.md`
- [x] 3.3 `/code-review high` in a fresh subagent; fix, log the rest as new BL items
- [x] 3.4 Update the permanent specs' non-requirement text, which archive leaves alone:
  - `palette-image`: the route re-encodes with `sharp`, and why there is no dithering
  - `report-page` Public Interface: `shareGate` in `share.ts`; `site-content`: `save-palette.tsx` reuses it
  - `analysis-eval`: `pnpm eval:run` also runs in CI weekly; the Edge Cases line on another machine moving a metric slightly now fails the weekly run
- [x] 3.5 BL-49 — push the branch, `gh workflow run eval-weekly.yml --ref backlog-23`, and wait for the run in the background. Green: note the run id and the holdout and pass-rate rows in design.md. A drift failure: take BL-49 out as design.md says. A failed photo fetch is not drift: re-run once
- [x] 3.6 Archive (`/opsx:archive` flow, no Tracker), preflight, push, PR, auto-merge with a merge commit. In the PR, name BL-04 and BL-28 as dropped, and ask the user to double-tap "Save my palette" on an iPhone after the deploy, then once more about 3 seconds later: the share sheet should open once, and the page should not take the late tap
