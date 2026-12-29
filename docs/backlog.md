# Backlog

Open items only. When one ships, **delete it**: its history lives in git and in the spec or
change that fixed it. The detail belongs in the linked spec or source; this file is the lean
index of what's left, grouped by area. Every item has the same shape:

```
- **[BL-nn] <Title>** — <what to do + why it matters, 1–2 sentences>.
  _Refs:_ `<spec / change / source>` · _Status:_ open | gated — <blocker> | deferred — <trigger>
```

**Ids** are `BL-nn` and **monotonic**. A new item takes the number on the `_Next id:_` line
below and bumps that line by one. Do not use the highest id still in the file, because it falls
every time a shipped item is deleted. Ids are **never reused**, so a `BL-nn` in a commit message
or an archived change always means the same item.

_Next id:_ **BL-129**

**Status** is one of: **open** (actionable now), **gated — X** (blocked on a named decision or
dependency), **deferred — X** (waiting on purpose for a named trigger). Split a multi-part item
into separate items rather than letting one grow into a paragraph.

**What goes here and what doesn't.** Work that a named later change already owns goes in the
plan's "Carried in from finished changes" list (Architecture and phases tab), not here. This file
holds what no change owns yet: phase-review findings left unfixed, and defects or gaps found
along the way that are worth fixing later. CLAUDE.md ("Backlog") says when to add and when to
fold items in.

## Site

- **[BL-116] Outfit lines pick "a" or "an" by first letter** — `seasonOutfits` writes "an" before
  any palette name starting with a vowel letter, so a future name like "Eucalyptus" or "Ube" would
  read "an eucalyptus top". Every name in today's 36 outfits reads right. Add an exception list if
  such a name joins an outfit.
  _Refs:_ `apps/web/src/lib/site-content/seasons.ts` (`an`), `t23-season-page-depth` review ·
  _Status:_ deferred — an outfit name whose letter and sound disagree

- **[BL-125] A late tap can download while the share sheet is pending** — the share lock ends after
  2 seconds, so a tap after that with the sheet still pending is refused by the browser: a Save
  downloads the image, "Share my season" opens its panel behind the sheet, and each sends an extra
  event. The design accepts it, on the belief that the open sheet covers the page; nobody has checked
  that on a phone. If a phone takes the tap, keep the lock and ignore the browser's
  `InvalidStateError` for a longer, bounded time: a longer lock would also block Android, where a
  second share works.
  _Refs:_ `apps/web/src/lib/report/share.ts` (`shareGate`), `backlog-23` review · _Status:_ deferred
  — until the iPhone check after the backlog-23 deploy shows the page taking a tap about 3 seconds
  after the first; no result is recorded, and the iOS Simulator is not set up on Oleg's Mac
  (backlog-24 triage, 2026-12-29)

## Analysis

- **[BL-102] Beauty filters pass the photo check** — the `filter` check flags only skin no
  natural skin has (near-gray, very saturated, or hue outside −10° to 100°), so a soft beauty
  filter that brightens and desaturates skin, like the guide's `filter.webp`, reads as lighter
  natural skin. The eval has no beauty-filtered photo, so no detector can be measured yet.
  _Refs:_ `packages/analysis/src/photo-check/index.ts` (`isFiltered`), `evals/variants.ts`, `backlog-14` design (BL-100) · _Status:_ gated —
  labeled real beauty-filtered photos in the eval. A synthetic variant cannot unblock it: a detector
  fitted to a transform we wrote measures only that transform, and on medium and deep skin it would
  trip the catch or false-reject ratchet (`backlog-16` triage, 2026-10-20)

- **[BL-13] Temperature reads cool and moves with the light** — skin hue moves with the light, so
  one person's temperature spreads across photos. The eye-white Lab offset (commit `1d28b3d`) was
  re-run in `backlog-2` triage (2026-10-13) on the current iris-free eye white (reference a\* 6.2,
  b\* 5.8): tuning agreement 0.5733 / 0.5800 / 0.5613 / 0.5513 / 0.5320 and temperature spread
  0.330 / 0.288 / 0.274 / 0.266 / 0.278 at k 0 / 0.25 / 0.5 / 0.75 / 1; holdout agreement 0.550 /
  0.488 / 0.498 / 0.560 / 0.529. No k passes t15-eval-growth's D6 rule (needs tuning +0.023 and
  holdout no worse than −0.036). The other references were swept on 2026-10-16 by replaying the
  MediaPipe cache (k 0 reproduces `results.json` exactly; the balance touches only traits, so
  false-reject and catch are unchanged), each with its tuning-set median as the reference. Rows
  are k 0.25 / 0.5 / 0.75 / 1, k 0 as above (tuning 0.5733, spread 0.330; holdout 0.550, 0.204):
  - teeth (brightest 30% of the inner mouth when brighter than skin; found on 56/116 photos):
    tuning 0.547 / 0.537 / 0.545 / 0.503, spread 0.312 / 0.325 / 0.343 / 0.363; holdout 0.535 /
    0.577 / 0.535 / 0.494, spread 0.172 / 0.150 / 0.151 / 0.164.
  - background (not hair, outside the face box grown 25%, above the chin; clothes leak in):
    tuning 0.512 / 0.479 / 0.475 / 0.464, spread 0.381 / 0.482 / 0.502 / 0.527; holdout 0.431 /
    0.535 / 0.473 / 0.431, spread 0.294 / 0.372 / 0.403 / 0.434.
  - background, near-neutral only (chroma ≤ 8; 55/116): tuning 0.563 / 0.533 / 0.503 / 0.533,
    spread 0.330 / 0.330 / 0.330 / 0.334; holdout 0.550 / 0.488 / 0.488 / 0.488, spread 0.222 /
    0.242 / 0.257 / 0.271.
  - gray-world (mean sRGB of the frame): tuning 0.563 / 0.543 / 0.580 / 0.519, spread 0.317 /
    0.347 / 0.388 / 0.418; holdout 0.473 / 0.435 / 0.498 / 0.456, spread 0.247 / 0.297 / 0.337 /
    0.372.

  None reaches tuning 0.596. Teeth at k 0.5 helps only the holdout. BL-39 caps what any white
  balance can do for label accuracy.
  _Refs:_ `packages/analysis/src/sampling/traits.ts`, `openspec/changes/archive/*-t15-eval-growth/design.md` (D6) · _Status:_ gated —
  more labeled people; eye white, teeth, background and gray-world all fail D6 (2026-10-16)

- **[BL-39] Skin hue barely separates warm and cool labels** — on the 26 tuning people,
  warm-labeled people average skin hue 49.2° and cool-labeled 46.9°, a 2.3° gap against a 9.2°
  person SD, so temperature cannot carry label accuracy (0.1765 tuning, 0.0588 holdout) whatever
  the white balance does. Look for
  another warm/cool cue (hair, eyes, lips, or the quiz) before tuning temperature further.
  _Refs:_ `packages/analysis/src/sampling/traits.ts`, `evals/README.md` · _Status:_ gated — more
  labeled people, or quiz answers recorded for the eval people: on 119 tuning photos every local
  cue tried (iris, lips, hair, skin re-centring) moves exact metrics a photo or less (backlog-1
  triage, 2026-10-13); still 26 tuning / 8 holdout people and no quiz answers in the manifest
  (backlog-2 triage, 2026-10-13)

- **[BL-50] Re-sweep the eye-white tint limit on the new measure** — `MAX_EYE_WHITE_CHROMA`
  (C\*ab 22) was tuned on the old brightest-40% eye white; tuning `tint` false rejects are 12 of 27.
  Swept in `backlog-2` triage (2026-10-13), C\*ab 20–32 in 0.1 steps, tuning set: every limit
  above 22 lowers agreement (0.5733 → 0.5700 at 22.1, 0.5567 at 22.2–22.6, 0.5527 at 22.7–23.5),
  and catch holds only to 22.7 with no copies of margin (tint false rejects 12 → 8 there). No
  limit keeps all four ratchets. Re-sweep when the set grows or the cast measure changes.
  _Refs:_ `packages/analysis/src/photo-check/index.ts`, `openspec/changes/archive/*-backlog-1/design.md` (Decision 4) · _Status:_ gated —
  more labeled photos, or a new cast measure; no limit holds agreement on today's set (backlog-2 triage, 2026-10-13)

- **[BL-51] A squint can pass the light checks unmeasured** — with 478 landmarks the eye white is
  null when fewer than 50 opening pixels lie outside the irises, and `dark` and `tint` are then
  skipped (`p07/6` moved from `dark` to a pass). Watch the null rate of `eye_white_lab` after the
  deploy; if real squints pass unmeasured, add a retake rule for a null eye white.
  Once it fires, the fix needs a new retake screen on the MVP canvas and reverses the photo-check
  requirement "Eye whites that cannot be measured do not reject a photo".
  _Refs:_ `packages/analysis/src/sampling/index.ts`, `openspec/changes/archive/*-backlog-1/design.md` · _Status:_ deferred —
  until about 50 production `photo_checked` events (PostHog, excluding preview hosts and Oleg's own
  sessions) reach the eye-white step after the backlog-1 deploy; 36 so far from 18
  people, 0 null. Counted on host `seasonly.me` only: Oleg's own sessions cannot be told apart, so
  36 is an upper bound (backlog-24 triage, 2026-12-29)

## Privacy

- **[BL-104] Tune the 3 s person-segmenter wait** — `outline()` gives up after a fixed 3 s. Once
  `photo_checked` carries the outline outcome and time (BL-68), set the wait from the late rate and
  the made-time spread.
  _Refs:_ `apps/web/src/lib/capture/photo.ts` · _Status:_ deferred — until about 50 production
  `photo_checked` passes on host `seasonly.me` carry the outline outcome; 25 so far, all `made`,
  24 of them within 152 ms and one in 2,044 ms. Oleg's own sessions cannot be told apart, so the
  count includes them (backlog-24 triage, 2026-12-29)

## Code quality

- **[BL-02] A hung crop upload is abandoned, not cancelled** — `upload()` in
  `@supabase/storage-js` 2.117 takes no abort signal, so after the 3 s timeout the request keeps
  running until the function's time limit ends it. It is harmless today because the response is
  already sent. Wire an `AbortController` through the client's `global.fetch`, or a newer
  storage-js that takes a signal.
  _Refs:_ `apps/web/src/lib/draping/crops.ts`, `openspec/specs/draping-preview/spec.md` ·
  _Status:_ deferred — until Sentry shows `crop upload failed` or `outline upload failed` events
  whose cause is `timed out after 3 s`, or storage-js adds a signal to `upload()`; 2.121.0 and
  3.0.0-next.29 still take none (2026-12-24). Sentry last checked 2026-10-19, none in 90 days; it
  could not be read in backlog-23 triage

- **[BL-127] The face and outline downloads have no time limit** — `readCrop` and `readMask` wait on
  storage without a limit, so a hung download keeps the report's draping section empty, and the
  function running, until the function's own limit. `download()` takes an abort signal: end it after
  4 s, so the section falls back to its two colors.
  _Refs:_ `apps/web/src/lib/draping/crops.ts` (`supabaseDownload`),
  `openspec/specs/draping-preview/spec.md` · _Status:_ open — found in backlog-24 triage, 2026-12-29

## Testing

- **[BL-123] The palette image tests render every image twice** — two cases in
  `palette-image.test.ts` each render all 12 images, about 25 s apiece, and the pre-commit hook runs
  them on every agent commit. Render once and share the bytes. In the same edit,
  check each chip's color in the element tree for all 12 seasons: Pure White is also the image's
  ground, so for that chip the pixel count proves neither its color nor its fill.
  _Refs:_ `apps/web/src/lib/palette-image/palette-image.test.ts`, `backlog-23` review · _Status:_
  open — edits an existing test, so it needs approval

- **[BL-124] The season page's double-tap test does not cite its scenario** — "shares once and sends
  one event on a double tap" proves the site-content scenario but cites only analytics, so the
  scenario's one citation is a unit test of the gate. Add the link.
  _Refs:_ `apps/web/src/lib/site-content/save-palette.dom.test.tsx`,
  `openspec/specs/site-content/spec.md#scenario-a-double-tap-on-the-save-link`, `backlog-23` review ·
  _Status:_ open — edits an existing test, so it needs approval

- **[BL-54] TikTok's in-app browser is untested against the bot check** — Instagram's passed on
  2026-10-17 (camera, analysis and report email on an iPhone, no 403). TikTok shows no tappable bio
  link below 1,000 followers, so nobody reaches its browser yet. Once the link exists, open
  seasonly.me from it on a phone and run one photo; if the check refuses it, decide what the bot
  check lets through.
  _Refs:_ `apps/web/src/app/api/analyze/route.ts` (`checkBotId`), Launch plan step 3 · _Status:_
  deferred — until the TikTok account has 1,000 followers and its bio link

## Design / UX

- **[BL-32] Pre-fill `/analyze` from the plugin's answers** — the plugin's link opens the quiz
  fresh, so a chat user answers the four questions twice. `/analyze` already accepts the four answers
  in its address (`handoffHref`, from the quiz page), so the link could carry them when all four were
  given. That also needs new `/privacy#chat-plugin` wording, two existing test edits
  (`result.test.ts`, `e2e/chat-plugin.spec.ts`), and the answers stripped from PostHog's
  `$session_entry_url`, which would repeat them on every event of the visit.
  _Refs:_ `apps/web/src/lib/mcp/result.ts` (`PLUGIN_LINK`), `openspec/specs/chat-plugin/spec.md`,
  `capture-flow` · _Status:_ deferred — until about 20 people have opened `/analyze` with
  `utm_source=chat-plugin`; 2 since 2026-10-13 (Oleg's call, backlog-23 triage; still 2 on 2026-12-29)

- **[BL-33] Rate-limit `/api/mcp`** — the endpoint is public and unauthenticated; a call is pure
  computation, so no limit ships. A plain per-IP Vercel firewall rule is the wrong fix now that both
  listings are live: Claude's users share Anthropic's addresses and ChatGPT's share OpenAI's, and the
  Hobby plan can count only by IP or JA4. If abuse shows, block its address, or start with a high
  threshold in Log mode.
  _Refs:_ `apps/web/src/app/api/mcp/route.ts` · _Status:_ deferred — if Vercel usage shows abuse;
  usage could not be read on 2026-12-24 or 2026-12-29 (the Vercel connection has no observability or
  firewall access), so this is unverified, not clean. Last count: about 15 sampled Sentry traces in 14 days,
  before the listings (backlog-15 triage, 2026-10-19)

- **[BL-126] A batch that cancels its own call holds `/api/mcp` open** — a JSON-RPC batch with a
  `tools/call` and a `notifications/cancelled` for the same id is never answered, in either order, so
  about 250 bytes hold the function open to its time limit. Drop the cancellations from a batch before
  the handler sees it.
  _Refs:_ `apps/web/src/app/api/mcp/route.ts`, `openspec/specs/chat-plugin/spec.md` · _Status:_ open —
  found in backlog-24 triage, 2026-12-29, on the local production build; not seen in production

- **[BL-128] The plugin's tool description does not say when the tool applies** — both directories ask
  for it. Add one descriptive sentence; it goes live in ChatGPT and Claude on merge.
  _Refs:_ `apps/web/src/lib/mcp/server.ts`, `openspec/specs/chat-plugin/spec.md` · _Status:_ open —
  split from BL-34; wording approved (Oleg, 2026-12-29)

- **[BL-34] Claude calls the plugin only after a per-chat "Use"** — in claude.ai, a first prompt
  makes Claude search the connector directory, offer a "Use" button and answer from its own
  knowledge; once the user clicks "Use", later prompts call `find_season_family` directly. Host
  behavior for custom connectors (host check 6.3, 2026-10-11; it did not change with "Tools already
  loaded"). Re-check with the listed connector, and sharpen the tool description only if it still
  skips the call.
  _Refs:_ `openspec/specs/chat-plugin/spec.md`, `docs/chat-plugin-listing.md` · _Status:_ gated —
  a re-check in claude.ai with the listed connector, in Oleg's signed-in account: a fresh chat per
  prompt, the old custom connector removed. The listing went live on 2026-12-13; no re-check is
  recorded since (backlog-24 triage, 2026-12-29). BL-128 adds a sentence on when the tool applies
  first (Oleg, 2026-12-29), so a pass cannot say whether the listing or the sentence did it
