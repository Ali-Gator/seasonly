## Lanes

| Id     | Lane   | Why                                                                                                |
| ------ | ------ | -------------------------------------------------------------------------------------------------- |
| BL-121 | A      | Its trigger is met: WebKit and Chromium document shares that never settle                          |
| BL-122 | A      | Found in triage, by reading the code; the same lock fixes it                                       |
| BL-119 | B      | The image's look is the user's to judge                                                            |
| BL-49  | A      | A technical choice, with the evidence from ten runs                                                |
| BL-04  | retire | No page renders a DOM card; the user agreed to drop it                                             |
| BL-28  | retire | Every chain ends at the right page, and half of it is forced by Vercel; the user agreed to drop it |
| BL-32  | D      | 2 people in 10 weeks used the plugin's link; the user kept it parked                               |
| BL-33  | D      | Needs production usage, which the Vercel connection could not read                                 |
| BL-34  | D      | Needs a run in claude.ai in the user's signed-in account                                           |
| BL-02  | D      | Needs a Sentry timeout, or a signal in storage-js                                                  |
| BL-116 | D      | No outfit name triggers it                                                                         |
| BL-51  | D      | 33 of about 50 production checks, 0 null                                                           |
| BL-104 | D      | 22 of about 50 production passes with an outline outcome                                           |
| BL-13  | D      | Needs more labeled people                                                                          |
| BL-39  | D      | Needs more labeled people, or their quiz answers                                                   |
| BL-50  | D      | Needs more labeled photos                                                                          |
| BL-102 | D      | Needs real beauty-filtered photos                                                                  |
| BL-54  | D      | Needs 1,000 TikTok followers                                                                       |

BL-02, BL-04, BL-28, BL-32, BL-33, BL-34, BL-49, BL-116, BL-119 and BL-121 had an investigator each. For the other parked items the count or the unchanged eval set decided it.

## Members

### BL-121 and BL-122: one share at a time, for 2 seconds

One helper in `apps/web/src/lib/report/share.ts`, `shareGate()`, used by `SavePalette`, `SaveButton` and `ShareButton`. It returns a function that takes the share to run and returns its result, or `undefined` when it ignored the tap:

- It keeps one number, the time the lock ends. A call before that time returns `undefined` without running the share.
- Otherwise it sets the lock to now + 2 s, runs the share, and clears the lock when the share settles, **only if the lock is still its own**. Without that check, a first share that settles late would release a newer share's lock.
- It uses `Date.now()` and no timer, so there is nothing to clean up on unmount.
- It must call the share synchronously. iOS refuses a share that starts after the tap.

Each component holds its own gate, `useState(shareGate)[0]`.

- **`save-palette.tsx`:** the `sharing` ref and its `try`/`finally` go. The gate wraps the `savePalette` call. The "not ready or cannot share" branch stays first and stays ungated: no share can be pending there. `preventDefault()` runs before the gate, for ignored taps too.
- **`actions.tsx`:** the gate wraps `savePalette` and `shareSeason`, **after** `await fileFor(...)`. Around the whole handler, a fetch slower than 2 s would let two waiting taps both share. An ignored tap returns before `track`.

**Why 2 seconds.** The lock only has to outlast a double tap; the open sheet covers the page after that. After it ends with the first share still pending, iOS refuses a new share and `savePalette` downloads the image, so the person still gets it. Chromium skips its pending check on Android, so the sheet can open again.

**Not `visibilitychange`,** which the bullet offered. From WebKit's source, a page stays visible while the share sheet is up, so it probably never fires for "Save Image", the documented case. This is read from source, not tested on a device.

**Do not treat `InvalidStateError` as a cancel in `share.ts`.** After a share that never settles, every later tap on iOS would then do nothing.

**Corrections to BL-121.** "Hypothetical; never seen" is wrong. iOS Safari left the promise pending after "Save Image" (https://bugs.webkit.org/show_bug.cgi?id=231995, fixed at about iOS 16.4, a version inferred from source tags). Chromium's `navigator_share.cc` says Android does not always report the end of a share. It has not been seen on seasonly.me: the locked link shipped on 2026-12-24.

**Accepted:** a share that never settles still sends no event.

**Tests.** Mock `Date.now` to pass the 2 seconds. The existing double-tap case in `save-palette.dom.test.tsx` clicks twice in one task and stays green unedited. In `actions.dom.test.tsx`, `click()` waits a macrotask, so a double tap needs two `el.click()` in one `act`.

### BL-119: a lighter palette image

In `apps/web/src/app/images/palette/[season]/route.tsx`, pass the `ImageResponse` bytes through `sharp(...).png({ palette: true, colours: 256, dither: 0, effort: 10 })` and answer with them, keeping the `ImageResponse`'s own headers (content type, cache control). The route is prerendered, so this costs build time only.

- **Dependency.** Add `sharp` to `apps/web` at the version the lockfile already holds for Next (0.35.5), so there is one copy. `pnpm-workspace.yaml` already allows its build script.
- **Measured** on the 12 built images: 2.41 MB to 1.20 MB, 96 to 110 KB each. 1.24 to 1.57% of pixels change, by at most 33 of 255 in a channel (Bright Spring). The triage sample of True Spring, Soft Autumn and Deep Winter, which Decision 1 was made on, showed 1.24 to 1.35% and 22. The changes are on text and chip edges; the fills stay exact.
- **`dither: 0`** matters: dithering would speckle the flat fills.
- **Tests.** Through `GET`, for all 12 seasons: at most 130,000 bytes, and each of the 30 hexes covers a chip-sized count of pixels in the decoded image. Decode with `sharp`. The count, not mere presence, is what proves the fill.
- `share-card` images are not touched.

**Correction to the bullet.** Its own fix, a small `srcset` variant, no longer pays. Since backlog-22 the save link fetches the full PNG when it comes near, next to the thumbnail. The browser shares that download (checked in Chromium, not in Safari), so a small variant would add bytes for most visits that reach it, and a second URL.

### BL-49: the weekly run can fail

`.github/workflows/eval-weekly.yml`:

- Drop the extraction cache step. Keep the photo cache, saved right after the fetch: `actions/cache` saves only when the job passes, so a drift failure would lose the photos. A cold extraction with cached photos took 3m23s, inside the 30-minute limit.
- Replace the inline report with `node scripts/eval-drift.ts <fresh> <committed>`, without `continue-on-error`. It writes the same table to the job summary, adds `passRate`, and exits 1 on drift.
- Update the header comment, which says "report-only".

`scripts/eval-drift.ts` has a pure function that takes both results and returns the table and the drifted metrics, tested in `scripts/__tests__/eval-drift.test.ts`. The metric list is `RATCHETED` from `evals/gate.ts`, imported.

**Do not edit `evals/*.ts`.** Those files are hashed, so any edit makes `results.json` stale.

**Tolerance 0, tuning set only.** All ten scheduled runs matched the four ratcheted tuning metrics exactly, both cold extractions included. `passRate` differs by one photo (0.6831 in CI, 0.6761 committed), so it is shown, not gated. The holdout was not readable in triage: `eval.run.ts` prints only the tuning metrics.

**Corrections to the bullet.** "Four consecutive clean runs" is met by count, but runs 3 to 10 reused run 2's extraction, and only run 1 fetched photos. Waiting longer would prove nothing more. The bullet also asks to hold each change to a fresh run. This batch does not: it needs a new required check on `main` and makes a merge wait on Wikimedia, and the four merges that changed the inputs since 2026-10-14 moved no metric. A bad result is now caught within a week, not before the merge.

**One cold run before archive.** No cold extraction has run on GitHub's current image (ubuntu-26.04). Task 3.5 dispatches one from the branch. If a ratcheted metric differs there, BL-49 leaves the batch: revert its files and its delta, and set the bullet to `gated` with the two values. No new decision is needed.

**Result (2026-12-24):** two cold extractions on ubuntu-26.04 passed, runs 51649903240 and 51650909401. In the second, all four ratcheted metrics equal the committed ones, on the tuning set and on the holdout. The pass rate is 0.6831 against 0.6761 on the tuning set and equal (0.6316) on the holdout. The table also goes to the log, through `tee`, because the job summary needs a signed-in browser. Both runs reused the cached photos, so the new save step after a fetch has not run yet.

### BL-04 and BL-28: dropped

Delete both bullets. `share-card` already records how the PNGs lay out long names. No redirect changes.

## Decisions

### Decision 1: BL-119, how to cut the image's weight

- **Options:** re-encode with a 256-color palette (about half the bytes, slight changes on edges); lossless only (about 12% less, same dependency); leave it.
- **Trade-off:** the palette version changes about 1.3% of pixels, which the user has to accept. Lossless changes nothing and saves little. Leaving it costs about 100 KB on each report and on season visits that scroll to the image.
- **Recommendation:** the palette version. It helps every use at the same address, so image search sees one image.
- **Answer:** the palette version, on a Soft Autumn side-by-side and the full re-encoded image (user, 2026-12-24).

### Decision 2: BL-32, whether the plugin's link carries the answers now

- **Options:** keep it parked; do it now, for four-answer calls only.
- **Trade-off:** doing it saves plugin visitors four questions, and needs new privacy wording, two existing test edits and a PostHog filter. 2 people have used the link since 2026-10-13.
- **Recommendation:** keep it parked until about 20 people have.
- **Answer:** keep it parked (user, 2026-12-24).

### Decision 3: BL-04 and BL-28, keep or drop

- **Options:** drop both; drop one; keep both with corrected notes.
- **Trade-off:** neither affects what a visitor sees. Keeping them costs a re-check in every sweep.
- **Recommendation:** drop both.
- **Answer:** drop both as won't-do (user, 2026-12-24).

### Decision 4: BL-49, where a fresh run counts

- **Options:** the weekly job fails on drift; a per-change job as a new required check; keep report-only.
- **Trade-off:** the per-change job blocks a bad merge, at 2 to 7 minutes on a few pull requests and a merge that depends on Wikimedia. The weekly job is later by up to a week, and it sees browser, runner and CDN changes that the input hash does not.
- **Answer:** the weekly job, at tolerance 0. A technical choice, made in triage (2026-12-24).
