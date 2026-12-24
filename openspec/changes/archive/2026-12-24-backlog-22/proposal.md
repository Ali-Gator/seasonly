## Why

"Save the palette image" is the most-tapped element on the season pages (8 taps by 6 people in the 45 days to 2026-12-23), and those pages are where search traffic now lands. On an iPhone it saves into Files instead of Photos, and nothing records whether a save finished. The other members close a tap-loss gap in the flow, a wait in an e2e helper that can pass early, and a cut-off board on the design canvas.

## What Changes

- "Save the palette image" on a season page opens the share sheet where files can be shared, and downloads otherwise. A finished save sends the new event `season_palette_saved` (BL-118). This reverses "no new client code" in `t24-search-appearance` decision 5; the server-rendered link stays.
- A tap on a link can no longer be lost on an `/analyze` address whose quiz answers were ignored (BL-115).
- The e2e helper `refreshRouter` waits for the refresh's own commit (BL-107).
- Board 16 Season 375 on the MVP canvas is split in two (BL-120). Done in triage, no repo code.

## Members

| Id     | Title                                                               | Lane |
| ------ | ------------------------------------------------------------------- | ---- |
| BL-118 | A season page's palette save sends no event                         | B    |
| BL-115 | A tap during hydration can still be lost on a quiz-answers address  | A    |
| BL-107 | The router-refresh e2e can read the page before the refresh commits | B    |
| BL-120 | Board 16 Season 375 is cut off on the canvas                        | C    |

**Parked:** BL-34 (Claude calls the plugin only after a per-chat "Use") waits for a re-check in claude.ai with the listed connector, in the user's signed-in account. Its status in `docs/backlog.md` now says so.

**Base branch:** `origin/main` at d795da5.

**Approved test edits:** the helper `refreshRouter` in `e2e/analysis-flow.spec.ts`, with no test name or assertion changed (design.md, Decision 2).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `site-content`: the season page's save link uses the share sheet where it can.
- `analytics`: a new event for a palette saved from a season page.
- `capture-flow`: the router sync after ignored quiz answers does not discard a link tap.

## Impact

- `apps/web/src/lib/site-content/` (a new client component), `apps/web/src/app/(site)/seasons/[season]/page.tsx`
- `apps/web/src/app/(flow)/analyze/flow.tsx`, `flow-state.ts`
- `e2e/analysis-flow.spec.ts` (helper only)
- `CLAUDE.md`: the `## Workflow config` section the backlog skills read, added on this branch
- Outside the repo, done in triage: MVP canvas version 82; the scheduled task `seasonly-search-checkpoint-jan` (2027-01-15) also counts `season_palette_saved`
- No new dependency, environment variable, migration or paid run
