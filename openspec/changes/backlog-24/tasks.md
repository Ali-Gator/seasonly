## 1. Spec deltas

- [x] 1.1 `chat-plugin`, `draping-preview` deltas — written in triage

## 2. Fixes — one subagent at a time, serially

- [x] 2.1 BL-126 — failing tests in `apps/web/src/app/api/mcp/route.test.ts`, with the existing `bodyWithin`: a batch of a tool call and its `notifications/cancelled`, in both orders, ends with the call's result ({@link openspec/specs/chat-plugin/spec.md#scenario-a-batch-that-cancels-its-own-call}). Also a plain batch of two calls answers both, a batch of cancellations only still answers 202, and a broken JSON body still answers 400 ({@link openspec/specs/chat-plugin/spec.md#requirement-the-mcp-endpoint-is-public-and-lists-one-tool}); these three are green before the fix. New cases only
- [x] 2.2 BL-126 — drop the cancellations from a batch in `apps/web/src/app/api/mcp/route.ts`, as design.md says, until 2.1 passes and every existing case stays green unedited
- [x] 2.3 BL-128 — failing test in `route.test.ts`: the listed tool's description names both questions it applies to ({@link openspec/specs/chat-plugin/spec.md#scenario-the-description-says-when-the-tool-applies})
- [x] 2.4 BL-128 — the approved sentence, word for word from design.md, in `apps/web/src/lib/mcp/server.ts`, until 2.3 passes. In `docs/chat-plugin-listing.md`, one line: a tool change on the published listings ships with the deploy, with no resubmission by both vendors' docs (read 2026-12-29)
- [x] 2.5 BL-127 — failing tests in a new `apps/web/src/lib/draping/crops-timeout.test.ts`, as design.md says: the download gets a 4 s signal, and once it aborts the route rejects and Sentry has the error, for the crop ({@link openspec/specs/draping-preview/spec.md#scenario-the-crop-download-hangs}) and the outline ({@link openspec/specs/draping-preview/spec.md#scenario-the-outline-download-hangs})
- [x] 2.6 BL-127 — the signal in `supabaseDownload`, `apps/web/src/lib/draping/crops.ts`, until 2.5 passes and `crops.test.ts` stays green unedited. In the same file, correct the `storeCrop` comment: a hung upload is abandoned after 3 s, and the function's time limit is not what ends the wait
- [x] 2.7 BL-123 — new case in `apps/web/src/lib/palette-image/palette-image.test.ts`: every season's 30 chips carry its hexes in palette order, read from the element tree ({@link openspec/specs/palette-image/spec.md#requirement-a-palette-image-shows-all-30-colors-with-names-and-hex-codes}). Prove it can fail with a wrong hex for one run
- [x] 2.8 BL-123 — merge "renders a 1080 × 1920 PNG for every season" and "stays under 130,000 bytes and fills every chip with exactly its hex" into one case, keeping every assertion and `{@link}`, and correct the Pure White comment (existing-test edit, approved: design.md Decision 1). Note the file's time before and after
- [x] 2.9 BL-124 — the second link in the comment over "shares once and sends one event on a double tap" in `apps/web/src/lib/site-content/save-palette.dom.test.tsx` (existing-test edit, approved: design.md Decision 2)
- [x] 2.10 BL-124 — new case in `apps/web/src/lib/report/actions.dom.test.tsx`: "Share my season" after a share that never settles ({@link openspec/specs/report-page/spec.md#requirement-share-my-season-hands-over-the-share-cards}). Prove it can fail by raising the lock in `shareGate` for one run

## 3. Verify, delete, review, archive, ship

- [x] 3.1 `pnpm fix`, `pnpm test`, `pnpm test:eval`; only if it says `results.json is stale`, run `pnpm eval:run`, commit `evals/results.json`, re-run
- [x] 3.2 BL-126 — on a local production build, send the batch in both orders with `curl` and see each end at once
- [x] 3.3 Delete the shipped bullets BL-123, BL-124, BL-126, BL-127, BL-128 and the dropped BL-02, BL-116 from `docs/backlog.md`. Keep BL-34; reword its mention of BL-128 as shipped
- [x] 3.4 `/code-review high` in a fresh subagent; fix, log the rest as new BL items
- [x] 3.5 Update the permanent specs' non-requirement text, which archive leaves alone:
  - `chat-plugin`, Endpoint line: cancellations are dropped from a batch before the handler, and why
  - `draping-preview`, Behavior: `readCrop` and `readMask` download with a 4 s signal, and a timeout answers 500
- [ ] 3.6 Archive (`/opsx:archive` flow, no Tracker), preflight, push, PR, auto-merge with a merge commit. In the PR, name BL-02 and BL-116 as dropped, and ask the user, after the deploy, to rerun the five positive and three negative prompts of `docs/chat-plugin-listing.md` in ChatGPT and Claude, and to decide whether to tell Anthropic about the new sentence
