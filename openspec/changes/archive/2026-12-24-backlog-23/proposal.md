## Why

The backlog had no open items, so this batch re-checked the gated and deferred ones. Four can be fixed now. A season page's save link can go dead until a reload, and the report's buttons handle a double tap wrongly. Every palette image is twice as heavy as it needs to be. The weekly eval run cannot fail when its numbers disagree with the committed ones. Two old items are not worth doing and leave the backlog.

## What Changes

- A share that never reports back no longer blocks "Save the palette image" on a season page: the lock ends after 2 seconds (BL-121).
- A double tap on a report's "Save my palette" or "Share my season" opens the share sheet once. Today the second tap downloads the image and shows "Saved", or opens the share panel behind the sheet, and sends an extra event (BL-122).
- The 12 palette images are re-encoded with a 256-color palette, about 200 KB down to about 100 KB each, at the same address (BL-119). New direct dependency of `apps/web`: `sharp`, already installed through Next.
- The weekly eval workflow extracts every photo afresh and fails when a ratcheted tuning metric differs from the committed result (BL-49).
- BL-04 and BL-28 are deleted as won't-do.

## Members

| Id     | Title                                                           | Lane   |
| ------ | --------------------------------------------------------------- | ------ |
| BL-121 | The season page's save link stays dead if a share never settles | A      |
| BL-122 | A double tap on a report's Save or Share starts a second share  | A      |
| BL-119 | The palette image is a 200 KB PNG                               | B      |
| BL-49  | Gate the eval on the CI run                                     | A      |
| BL-04  | The design system's ShareCard overflows on long names           | retire |
| BL-28  | Two redirect hops on legacy URL shapes                          | retire |

**Parked:**

- BL-32 (pre-fill `/analyze` from the plugin): waits for about 20 people through the plugin's link; 2 so far. The user's call, 2026-12-24.
- BL-33 (rate-limit `/api/mcp`): waits for signs of abuse. Usage could not be read in triage.
- BL-34 (Claude's per-chat "Use"): waits for a re-check in claude.ai with the listed connector, in the user's signed-in account.
- BL-02 (hung crop upload): waits for a timeout in Sentry, or an abort signal in storage-js; 2.121.0 has none.
- BL-116 ("a" or "an"): waits for an outfit name whose first letter and sound disagree; none of the 36 outfits has one.
- BL-51, BL-104: wait for about 50 production photo checks; 33 and 22 so far.
- BL-13, BL-39, BL-50, BL-102: wait for more labeled people or photos; the eval set has not grown.
- BL-54: waits for 1,000 TikTok followers.

**Base branch:** `origin/main` at 6ec1051.

**Approved test edits:** none needed.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `site-content`: the save link works again 2 seconds after a share that never settles.
- `report-page`: a second tap on Save or Share during a share does nothing.
- `analytics`: an ignored tap sends no event.
- `palette-image`: a size limit, with exact chip colors.
- `analysis-eval`: the weekly run fails when it disagrees with the committed result.

## Impact

- `apps/web/src/lib/report/share.ts`, `actions.tsx`; `apps/web/src/lib/site-content/save-palette.tsx`
- `apps/web/src/app/images/palette/[season]/route.tsx`, `apps/web/package.json`, `pnpm-lock.yaml`
- `.github/workflows/eval-weekly.yml`, a new `scripts/eval-drift.ts`, `evals/README.md`
- No environment variable, migration, paid run, canvas change or new required check on `main`
