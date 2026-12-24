## Lanes

| Id     | Lane | Why                                                                                         |
| ------ | ---- | ------------------------------------------------------------------------------------------- |
| BL-118 | B    | The event's name and the return of client code on season pages are product calls            |
| BL-115 | A    | A small fix by construction, no existing test changes                                       |
| BL-107 | B    | Edits a helper in an existing test file                                                     |
| BL-120 | C    | The whole fix is a canvas edit                                                              |
| BL-34  | D    | Needs a run in claude.ai with the listed connector, in the user's signed-in account; parked |

## Members

BL-107 and BL-120 have no spec delta on purpose: one edits a test helper, the other only the canvas.

### BL-118: the season page's palette save

A new client component in `apps/web/src/lib/site-content/save-palette.tsx` renders the same anchor (`href`, `download`, text, classes) and replaces the one in `apps/web/src/app/(site)/seasons/[season]/page.tsx`. It reuses `fileFor`, `savePalette` and `downloadFile` from `@/lib/report/share`, `paletteUrl` and `paletteFile` from `@/lib/palette-image/file`, and `track` from `@/lib/analytics`. `share.ts` (one comment aside) and the report's `SaveButton` do not change.

- **Fetch near the viewport.** An `IntersectionObserver` on the anchor (`rootMargin` about 200px) calls `fileFor` once and keeps the resolved `File` in a ref. Not on mount, as `SaveButton` does: that would download the 200 KB PNG on every visit. Not on the thumbnail's `onLoad`: the image can load before hydration, and React then never calls it. Disconnect after the first hit and on unmount.
- **Decide at the tap, synchronously.** iOS refuses `share` once the tap's activation was spent awaiting a fetch. No file in the ref, or `canShare` refuses it: send `season_palette_saved` with `download` and let the anchor's own download run; `fileFor` runs again, so a failed fetch does not turn the share sheet off for the visit (review). The anchor's download is kept where files cannot be shared because some in-app browsers ignore a `blob:` one (review). Otherwise: `preventDefault()`, then `savePalette`, which shares, or downloads when the sheet fails. Track `download` when its `download` closure ran, else `share-sheet`, and nothing on `idle`.
- **One save per tap.** A ref ignores a tap (with `preventDefault()`) while a share is pending. Without it, a double tap makes the second `share` reject with `InvalidStateError`, which `savePalette` treats as a failed sheet and downloads.
- **No "Saved" state.** The approved boards (canvas version 81, 16 Season 375 and 1280) show only the link.
- Update the JSX comment above the section, which says "a plain img and link". Image search depends on the server-rendered `<img>`, which stays.

**Accepted:** a computer whose browser can share files opens the share sheet instead of downloading, as the report's button does. `download` means the download started; a page cannot see it finish.

**Corrections to the bullet.** "Sends no event" is true only of named events: PostHog autocapture records the tap (8 taps, 6 people in 45 days). It does not record how the save ended. The report has sent no `palette_saved` in the last 10 weeks. "The funnel review" ended on 2026-11-23; the next reader is the 2027-01-15 checkpoint task, which now counts the new event (approved by the user, 2026-12-23).

### BL-115: the router sync after ignored answers

In `flow.tsx`, the mount layout effect dispatches `preset-answers` whenever it strips something, with `answers` possibly null. In `flow-state.ts` the event's `answers` becomes `QuizAnswers | null`, and the reducer returns the same state object for null. A dispatch from a layout effect takes React's sync lane, and `performSyncWorkOnRoot` flushes pending passive effects first, so Next's history patch and the router sync run in the commit's own task. `start=camera` and accepted answers already rely on this.

**A comment must say why the null dispatch is there**, or it reads as dead code. It must stay a reducer dispatch: `useState` with an equal value can bail out before scheduling. Keep the order: answers first, then `start-camera`.

**Proven in triage** with the repo's React 19.3.0 in jsdom, outside `act`, with a stand-in component: without a dispatch the passive effect's microtask missed the commit's microtasks in 20 of 20 runs; with a no-op reducer dispatch it landed in 20 of 20. The same held in StrictMode and in the production build. The lost tap itself was never reproduced.

**The test.** A new case in `flow.dom.test.tsx`: unmount, set the address to `/analyze?veins=green` with `{ __NA: true }` as the state, turn `IS_REACT_ACT_ENVIRONMENT` off, render with a new root and no `act`, wait for the first `replaceState` (the strip), chain about 10 microtasks with no timer, and expect the second `replaceState`, whose state has no `__NA`. Restore the flag before `afterEach` unmounts inside `act`. Do not copy "syncs the router once within a microtask of the mount effects": `act` flushes passive effects itself, so that shape is green before the fix. The case must be red first. If it cannot be made red, stop and report; do not ship an unproven test.

**Corrections to the bullet.** Only ignored answers (refused or incomplete) are exposed, because accepted ones already dispatch. A tap React replays during hydration is already safe, since that hydration commits in the sync lane. The exposed tap is one handled right after an ordinary hydration commit, so no trusted-click e2e is needed. Nothing in the app links to such an address; the cost is one tap the person repeats.

### BL-107: `refreshRouter`

In `e2e/analysis-flow.spec.ts`, the helper stops comparing the tree object in `history.state`. In the same `page.evaluate` that calls `router.refresh()`, it first writes a marker key into the current state: `history.replaceState({ ...history.state, <marker>: true }, "")`. The state still carries `__NA`, so Next's patch passes it through and dispatches nothing. After the response, the helper waits until the marker is gone. Remove the `setTimeout` wait and its comment in the same edit; fix the doc comment where it goes stale.

Why the marker is unique to the refresh, in Next 16.3.8: `HistoryUpdater` copies the current `history.state` into the new one only when `pushRef.preserveCustomHistoryState` is true. A restore, which the flow's sync causes, sets it to true (`completeTraverseNavigation`); a refresh goes through `navigateToKnownRoute` to `completeSoftNavigation`, which sets it to false. The tree object, today's signal, is new after either commit. If Next changes this, the wait times out loudly.

**Corrections to the bullet.** Capture and refresh run in one synchronous `evaluate`, so nothing lands between them; the window is between the capture and the refresh's own commit. The request-URL check covers two of the three callers: "a fresh load of the camera link keeps other parameters and the hash, also after a router refresh" discards the returned URL.

**How to check it.** Run the three callers against the dev server and with `CI=1`. Then comment out the router sync in `flow.tsx` and confirm all three fail; restore it.

No spec text changes: the requirement describes the app, not the helper.

### BL-120: board 16 Season 375

Done in triage on the MVP canvas (https://claude.ai/artifact/Q83bgjLjtYk2sS1ovCffy3), version 82 (`1798007523-a7c2`).

- "16 /seasons/soft-autumn · season template · 375" (`Season.dc.html`) ends after "Keep the palette on your phone", 7600 px tall. Its file name and title stay, because `site-content` and a comment in `page.tsx` name the board.
- New: "16 /seasons/soft-autumn · season template · 375 · bottom (from the famous people)" (`Season-bottom.dc.html`), 375 × 2600 at x 4085, y 21800, under the 1280 board: famous people, neighbouring seasons, "Is this you?", footer. Copy and styling are unchanged.

**Approved:** Oleg, 2026-12-23 — canvas version 82, boards "16 /seasons/soft-autumn · season template · 375" and "… · 375 · bottom"

**Corrections to the bullet.** The board was declared 8500 px, over the canvas's 8000 px limit, and its content measured 10,025 px. The famous people had to move too: the top half still measured 8,097 px with them. The questions section was never drawn on this board; the user chose in `t21-searched-season-names` to reuse the How it works style without one.

## Decisions

### Decision 1: BL-118, how a season-page save works and is counted

- **Options:** the share sheet with its own event `season_palette_saved`; the share sheet with the report's `palette_saved` plus a source property; leave the plain link and read autocapture.
- **Trade-off:** its own event keeps "Landing to share" about reports, with no edit in PostHog, but gives saves two names. Reusing `palette_saved` gives one name, but season saves by people who already opened a report would count in the funnel unless filtered by hand. Leaving the link costs nothing, and keeps iPhone saves going to Files. Both share-sheet options add client code to season pages, which `t24-search-appearance` decision 5 had ruled out.
- **Recommendation:** its own event. `quiz_page_completed` beside `quiz_completed` is the precedent.
- **Answer:** the share sheet with its own event (user, 2026-12-23)

### Decision 2: BL-107, editing an existing test helper

- **Options:** edit `refreshRouter` in `e2e/analysis-flow.spec.ts` so it waits for the marker to go, and drop its timer; leave it and drop the item; not now.
- **Trade-off:** the early pass is unlikely and was never seen, but when it happens a check proves nothing. The edit leans on a Next internal, as the current wait does. No test name, assertion or citation changes.
- **Recommendation:** edit. It is one function.
- **Answer:** edit approved (user, 2026-12-23)
