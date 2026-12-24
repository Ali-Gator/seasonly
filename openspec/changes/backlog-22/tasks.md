## 1. Spec deltas and design

- [x] 1.1 `site-content`, `analytics`, `capture-flow` deltas — written in triage
- [x] 1.2 BL-120 — MVP canvas version 82, boards split and approved (design.md); no repo code

## 2. Fixes — one subagent at a time, serially

- [x] 2.1 BL-115 — failing test in `apps/web/src/app/(flow)/analyze/flow.dom.test.tsx`, outside `act` as design.md describes: on `/analyze?veins=green` the router sync runs within the microtasks after the strip ({@link openspec/specs/capture-flow/spec.md#scenario-the-router-sync-after-ignored-answers}); confirm it is red. Also a case in `flow-state.test.ts`: `preset-answers` with null answers returns the same state object
- [x] 2.2 BL-115 — dispatch `preset-answers` on every strip in `apps/web/src/app/(flow)/analyze/flow.tsx`, accept null in `flow-state.ts`, with the comment on why, until 2.1 passes and every existing case stays green unedited
- [ ] 2.3 BL-107 — edit only the helper `refreshRouter` in `e2e/analysis-flow.spec.ts` (approved, Decision 2): marker key, wait for it to go, no timer. Run its three callers against the dev server and with `CI=1`; then disable the router sync in `flow.tsx`, confirm all three fail, and restore it
- [ ] 2.4 BL-118 — failing tests in a new `apps/web/src/lib/site-content/save-palette.dom.test.tsx`, with `IntersectionObserver`, `fetch` and `navigator.share` stubbed, and a different season per case (`fileFor` caches files by URL for the module's life, so a shared season can turn the no-fetch and not-ready cases green by accident): share sheet ({@link openspec/specs/site-content/spec.md#scenario-saving-from-a-phone}, {@link openspec/specs/analytics/spec.md#scenario-saved-through-the-share-sheet}); no file sharing ({@link openspec/specs/site-content/spec.md#scenario-saving-where-files-cannot-be-shared}); tap before the image is ready and after a failed fetch ({@link openspec/specs/site-content/spec.md#scenario-tapping-before-the-image-is-ready}, {@link openspec/specs/analytics/spec.md#scenario-saved-by-download}); closed sheet ({@link openspec/specs/site-content/spec.md#scenario-closing-the-share-sheet}, {@link openspec/specs/analytics/spec.md#scenario-the-share-sheet-is-closed}); no fetch before the link is near ({@link openspec/specs/site-content/spec.md#scenario-a-visit-that-never-reaches-the-link}); a double tap shares once and sends one event ({@link openspec/specs/analytics/spec.md#requirement-a-palette-saved-from-a-season-page-has-its-own-event})
- [ ] 2.5 BL-118 — `apps/web/src/lib/site-content/save-palette.tsx`, used in `apps/web/src/app/(site)/seasons/[season]/page.tsx` in place of the anchor, until 2.4 passes. The palette tests in `content.test.tsx` stay green unedited, which proves the anchor is still in the server HTML; confirm in `pnpm build` output that `/seasons/[season]` stays prerendered

## 3. Verify, delete, review, archive, ship

- [ ] 3.1 `pnpm fix`, `pnpm test`, `pnpm test:eval`; only if it says `results.json is stale`, run `pnpm eval:run`, commit `evals/results.json`, re-run
- [ ] 3.2 Delete shipped bullets BL-118, BL-115, BL-107, BL-120 from `docs/backlog.md`
- [ ] 3.3 `/code-review high` in a fresh subagent; fix, log the rest as new BL items
- [ ] 3.4 Update the permanent specs' non-requirement text, which archive leaves alone:
  - `capture-flow` Behavior: replace the last sentence of the `?start=camera` bullet (names BL-115), and in the next bullet say `preset-answers` is dispatched on every strip, with null when the answers are ignored, and why
  - `site-content` Public Interface: add `save-palette.tsx`; Behavior: replace "a plain download link" and "The link sends no event (BL-118)", and say the phone board is two boards since canvas version 82
  - `analytics`: add the `season_palette_saved` row to the event table (fired from `save-palette.tsx`; `method`)
- [ ] 3.5 Archive (`/opsx:archive` flow, no Tracker), preflight, push, PR, auto-merge with a merge commit; in the PR, name BL-34 as parked and say `CLAUDE.md` gained the Workflow config section, and ask the user to tap the link on a season page on an iPhone after the deploy: the share sheet should offer "Save Image"
