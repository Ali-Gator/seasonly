## Why

Two test items were open, and re-checking the parked items turned up two defects. One small request can hold `/api/mcp` open until the function's time limit, and a hung download can leave a report's draping section without a face or a message for as long. The chat plugin's tool also never says when it applies, which both directories ask for.

## What Changes

- A JSON-RPC batch that cancels its own call gets its answer and ends, instead of holding the function open (BL-126).
- The face and outline downloads end after 4 s, so a report falls back to its two colors (BL-127).
- The plugin's tool description gains one sentence on when the tool applies (BL-128). It goes live in ChatGPT and Claude on merge.
- The palette image tests render the 12 images once instead of twice, and check every chip's color in the element tree (BL-123).
- The season page's double-tap test cites the scenario it proves, and "Share my season" gets a test for a share that never reports back (BL-124).
- BL-02 and BL-116 are deleted as won't-do.

## Members

| Id     | Title                                                            | Lane   |
| ------ | ---------------------------------------------------------------- | ------ |
| BL-126 | A batch that cancels its own call holds `/api/mcp` open          | A      |
| BL-127 | The face and outline downloads have no time limit                | A      |
| BL-128 | The plugin's tool description does not say when the tool applies | B      |
| BL-123 | The palette image tests render every image twice                 | B      |
| BL-124 | The season page's double-tap test does not cite its scenario     | B      |
| BL-02  | A hung crop upload is abandoned, not cancelled                   | retire |
| BL-116 | Outfit lines pick "a" or "an" by first letter                    | retire |

BL-126 and BL-127 were found in this triage. BL-128 was split from BL-34.

**Parked:**

- BL-125 (a late tap under the share sheet): waits for a look at a real iOS share sheet, on the user's iPhone or in the Simulator, which is not set up on this Mac.
- BL-34 (Claude's per-chat "Use"): waits for a re-check in claude.ai with the listed connector, in the user's signed-in account.
- BL-33 (rate-limit `/api/mcp`): waits for signs of abuse. Usage could not be read.
- BL-51, BL-104: wait for about 50 production photo checks; 36 and 25 so far.
- BL-32 (pre-fill `/analyze` from the plugin): waits for about 20 people through the plugin's link; 2 so far.

Not investigated: BL-13, BL-39, BL-50 and BL-102 wait for more labeled people or photos, and BL-54 for 1,000 TikTok followers.

**Base branch:** `origin/main` at 22fb30a.

**Approved test edits:**

- `apps/web/src/lib/palette-image/palette-image.test.ts`: two cases become one (design.md, Decision 1).
- `apps/web/src/lib/site-content/save-palette.dom.test.tsx`: one comment line (design.md, Decision 2).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `chat-plugin`: a batch that cancels its own call still ends; the description says when the tool applies.
- `draping-preview`: a hung crop or outline download is cancelled after 4 s.

## Impact

- `apps/web/src/app/api/mcp/route.ts`, `apps/web/src/lib/mcp/server.ts`, `apps/web/src/lib/draping/crops.ts`
- Tests: `route.test.ts` of `/api/mcp`, `palette-image.test.ts`, `save-palette.dom.test.tsx`, `actions.dom.test.tsx`, a new `apps/web/src/lib/draping/crops-timeout.test.ts`
- `docs/chat-plugin-listing.md`, `docs/backlog.md`
- No dependency, environment variable, migration, paid run or canvas change
