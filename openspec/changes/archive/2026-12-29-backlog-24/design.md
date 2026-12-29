## Lanes

| Id     | Lane   | Why                                                                           |
| ------ | ------ | ----------------------------------------------------------------------------- |
| BL-126 | A      | Found in triage and reproduced on the local production build                  |
| BL-127 | A      | Found in triage; the storage client already takes a signal on `download()`    |
| BL-128 | B      | Reverses a recorded "only if", and the text goes live in two stores           |
| BL-123 | B      | Edits two existing tests                                                      |
| BL-124 | B      | Edits an existing test's comment                                              |
| BL-02  | retire | No effect a person sees and no evidence of a hang; the user agreed to drop it |
| BL-116 | retire | None of the 372 palette names triggers it; the user agreed to drop it         |
| BL-125 | D      | Needs one look at a real iOS share sheet                                      |
| BL-34  | D      | Needs a run in claude.ai in the user's signed-in account                      |
| BL-33  | D      | Needs production usage, which the Vercel connection could not read            |
| BL-51  | D      | 36 of about 50 production checks, 0 null                                      |
| BL-104 | D      | 25 of about 50 production passes with an outline outcome                      |
| BL-32  | D      | 2 of about 20 people through the plugin's link                                |

BL-02, BL-33, BL-34, BL-116, BL-123, BL-124 and BL-125 had an investigator each. A PostHog count decided BL-32, BL-51 and BL-104.

## Members

### BL-126: a batch that cancels its own call

In `apps/web/src/app/api/mcp/route.ts`, a small function runs before the handler. It reads `request.clone()` as JSON. When the body is an array that holds a `notifications/cancelled` and something else, it returns a new `Request` with the same URL, method, abort signal and headers, less `content-length`, and the array without the cancellations. A message with an `id` is a request, whatever its method, so it stays and gets its reply (found in the review). Every other body goes through as the original request: a single message, a plain batch, a batch of cancellations only, an empty batch, and JSON that does not parse. `withErrorCapture` stays outermost.

**Why the stream hangs.** The SDK drops the reply to a cancelled request, as the protocol asks, and its stream then waits for a reply that never comes. Both orders hang.

**Measured in triage,** on the local production build: call and cancel, protocol 2025-06-18, 2025-03-26 and no version header, all open until the client gave up (8 s, and 40 s with only keepalives). A single call, a batch of one, a duplicate id and an empty batch all ended at once. A run in production was not tried.

**The fix was probed** in a scratch copy with the pinned versions and a stand-in tool. Ten bodies ended at once: a single call, both orders of call and cancel, two calls and a cancel, a plain batch, a batch of cancels, a single cancel, an empty batch, a batch with `null`, and broken JSON. Every call got its reply.

**Not chosen:**

- **Refusing all batches.** Protocol 2025-03-26 says a server must accept them, and a client that sends no version header counts as that version. Production traffic could not be read, so nothing shows that no host sends one.
- **An upgrade.** `mcp-handler` and `@modelcontextprotocol/server` 2.6.0, the latest on 2026-12-29, hang the same way.
- **A shorter `maxDuration`.** It only shortens the hang, as in backlog-18.

**Allowed by the protocol?** It lets a server ignore a cancellation for a request that cannot be cancelled. The tool answers in under 1 ms, so there is nothing to stop.

**Accepted:** a batch of 100 card reads still returns about 100 times its own size. The SDK caps a batch at 100 messages, and BL-33 owns limits on volume.

### BL-127: a limit on the face downloads

`supabaseDownload` in `apps/web/src/lib/draping/crops.ts` passes `{ signal: AbortSignal.timeout(4000) }` as the third argument of `download()`. Nothing else changes: `readCrop` and `readMask` throw what comes back, `withErrorCapture` reports it, and Next answers 500. The report's own error handling then shows the two colors and "We couldn't load your photo, so this shows the two colors only."

- **4 s, for both.** The report hides the face for at most 4 s and drops the outline after the same time, so a longer wait for the outline gains nothing. A crop is at most 512 KB, about 30 KB in practice.
- **Checked against the installed client,** with a local server that never answers and one that stops halfway through the body. The first came back as a `StorageUnknownError`, the second was thrown as a `TimeoutError`, both at the limit. Neither counts as "not found".
- **The signal stays inside `supabaseDownload`.** Through the `CropDownload` seam, a second argument would break two existing tests that pin the exact call.
- **Not `withTimeout`.** It reports the error and swallows it, and the route needs the throw to answer 500.

**Tests.** A new file, `crops-timeout.test.ts`, mocks `@/lib/supabase` with a download that settles only when its signal aborts, and spies on `AbortSignal.timeout` to hand out a controlled signal, because fake timers do not drive it. It drives both routes through `GET`.

The daily retention job's storage calls have no limit either. Nobody waits on them, so they stay as they are.

### BL-128: when the tool applies

In `apps/web/src/lib/mcp/server.ts`, the description gains, after its first sentence:

> Applies when a person asks which color season they are or which colors suit their natural coloring.

It describes; it does not instruct, which the spec forbids. It must not pull in the listing's three negative cases: a selfie, "Soft Autumn or True Autumn?", and a wedding outfit.

- **No resubmission.** OpenAI's and Claude's docs, read through a summarizer on 2026-12-29, both say a tool change on a published listing ships by deploying the server. `docs/chat-plugin-listing.md` gets this in one line. Untested for this listing.
- **Anthropic's directory policy** asks developers to report material changes to a tool description. Whether one sentence is material is not known. The PR names it; the user decides whether to write.
- **No test covers tool selection.** After the deploy, the user reruns the listing's five positive and three negative prompts in both hosts. The PR asks for it.
- BL-34 stays, for the "Use" re-check only.

### BL-123: render once

In `apps/web/src/lib/palette-image/palette-image.test.ts`:

- "renders a 1080 × 1920 PNG for every season" and "stays under 130,000 bytes and fills every chip with exactly its hex" become one case with one loop over `generateStaticParams()`. It keeps every assertion: 12 params, status 200, content type, 1080 × 1920, at most 130,000 bytes, 30 distinct hexes and the pixel count. It keeps all three `{@link}` lines and the 180 s timeout. One loop, not `beforeAll`: Vitest's hook timeout is far below the render time.
- A new case reads the element tree for all 12 seasons: the `chip:` entries of `flatten(paletteImage(slug))` equal the season's 30 hexes in palette order. It renders nothing.
- The comment on Pure White is corrected.

**Measured:** 31.0 s and 28.2 s for the two cases, 94% of it rendering. The merge saves about 28 s in this file; the whole hook may gain less, since files run in parallel.

**Corrections to the bullet.** It said the pixel count proves Pure White's color and not its fill. It proves neither: with the chip filled red, Deep Winter still has 1.68 million white pixels against a threshold of about 6,800. Its own remedy, a pixel inside the chip, cannot show a missing fill, because the ground is the same white. The tree check shows the color the chip asks for, and the other chips show that the renderer paints what is asked.

### BL-124: the citation

- `save-palette.dom.test.tsx`: the comment over "shares once and sends one event on a double tap" also links `openspec/specs/site-content/spec.md#scenario-a-double-tap-on-the-save-link`, in the two-link form the file already uses. No assertion changes.
- `actions.dom.test.tsx`: a new case for `ShareButton`, beside the `SaveButton` one: after a share that never settles, a tap at 1,999 ms is ignored and one at 2,001 ms shares again. backlog-23 wrote that rule for "Share my season" and tested it only for Save. The code already does it, so the case is green at once; prove it can fail by raising the lock in `shareGate` for one run.

### BL-02 and BL-116: dropped

Delete both bullets. The comment in `seasons.ts` that names BL-116 stays true and stays. An upload that times out still reaches Sentry.

**Correction to BL-02.** It said a hung upload runs until the function's time limit. From the code, `after()` waits for the timeout and the Sentry flush, about 5 s, and only the idle socket outlives it. This was read, not measured.

## Decisions

### Decision 1: BL-123, editing two existing tests

- **What changes:** in `palette-image.test.ts`, "renders a 1080 × 1920 PNG for every season" and "stays under 130,000 bytes and fills every chip with exactly its hex" merge into one case, and a wrong comment goes. A new case checks chip colors in the tree.
- **Options:** merge and add the tree check; add the tree check only; not now.
- **Trade-off:** the merge saves about 28 s a run, and one failing case then covers size, weight and colors together.
- **Recommendation:** merge. No check is lost.
- **Answer:** approve the merge (user, 2026-12-29).

### Decision 2: BL-124, a comment in an existing test

- **What changes:** in `save-palette.dom.test.tsx`, "shares once and sends one event on a double tap" gets a second link in its comment.
- **Options:** add the link; not now.
- **Trade-off:** none in behavior. A duplicate test would avoid the edit and add upkeep.
- **Recommendation:** add the link.
- **Answer:** approve the comment (user, 2026-12-29).

### Decision 3: BL-128, the description sentence now or after the re-check

- **Options:** add it now; wait for the claude.ai re-check; other wording.
- **Trade-off:** both directories ask for it, and it goes live in both hosts on merge. A later re-check can then not tell whether the listing or the sentence helped.
- **Recommendation:** add it now.
- **Answer:** add it now, in the wording above (user, 2026-12-29).

### Decision 4: BL-02 and BL-116, keep or drop

- **Options:** drop both; drop BL-116 only; keep both parked.
- **Trade-off:** neither affects anyone today, and each costs a re-check in every sweep.
- **Recommendation:** drop both.
- **Answer:** drop both as won't-do (user, 2026-12-29).

### Decision 5: BL-126 and BL-127, how to fix them

- **Answer:** drop cancellations from batches, and a 4 s signal inside `supabaseDownload`. Technical choices, made in triage (2026-12-29); the reasons are above.
