# analytics Specification

## Purpose

Measures the funnel from landing to share in PostHog, one event per step, so the demand gate and the share and email opt-in rates can be read, without sending PostHog anything that identifies a person or opens their report.

## Public Interface

```typescript
// apps/web/src/lib/analytics/index.ts (client)
export function track(name: string, props: Record<string, unknown>): void; // no-op until posthog-js has loaded
export const maskReportIds: BeforeSendFn; // posthog-js before_send; null passes through

// apps/web/src/lib/observability/posthog.ts
// initPostHog() passes { before_send: maskReportIds, advanced_disable_flags: true }

// apps/web/src/lib/report/actions.tsx
export function ShareButton(props: { /* … */ place?: "header" | "actions" }): JSX.Element; // default "actions"
```

| Event                   | Fired from                                         | Properties                                                                                                   |
| ----------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `quiz_completed`        | `flow.tsx`, Next on the last question, answered    | `quiz_only` (`state.quizOnly`)                                                                               |
| `quiz_page_completed`   | `quiz-page.tsx`, "See my result"                   | `result`: the family, or the no-result reason                                                                |
| `analysis_failed`       | `flow.tsx`, the analyze request's `.catch`         | `quiz_only` (`!request.photo`), `blocked` (true when the analyze route answered 403); not when `left` (Back) |
| `report_requested`      | `flow.tsx`, "Get my full report" with a report id  | `quiz_only` (`agreement === "quiz-only"`)                                                                    |
| `email_submitted`       | `_email/step.tsx`, on `open`, before `router.push` | none                                                                                                         |
| `share_tapped`          | `ShareButton`, after `shareSeason`                 | `place`, `outcome` (`shared`, `panel`, `cancelled` for idle)                                                 |
| `share_card_downloaded` | the share panel's Download links                   | `ratio` (`story`, `post`)                                                                                    |
| `palette_saved`         | `SaveButton`, on `saved`                           | `method` (`download` when the closure ran, else `share-sheet`)                                               |
| `season_palette_saved`  | `save-palette.tsx`, a season page's save link      | `method` (`share-sheet`, `download`)                                                                         |
| `premium_tapped`        | `PremiumCard`, on `clicked`                        | none                                                                                                         |

## Behavior

- `maskReportIds` walks an event's `properties`, `$set` and `$set_once`: every string, object key (`$heatmap_data` is keyed by URL) and nested array or plain object. In each string, `/r/`, `/api/face/` or `/api/reports/` followed by exactly 22 characters of `[A-Za-z0-9_-]`, not followed by another, becomes `/r/:id` (`/api/face/:id`, `/api/reports/:id`). The pattern is written out rather than imported from `lib/draping/crops.ts` (server client); a test pins it to `REPORT_ID`.
- PostHog flags are off (`advanced_disable_flags`): the flags request sends the first page's URL as `$initial_*` person properties outside `before_send`. Nothing reads a flag yet.
- No code calls `identify`, `alias`, `register` or `setPersonProperties`, or passes `$set`; a test scans `apps/web/src`.
- The funnel is the saved insight [Landing to share](https://eu.posthog.com/project/290879/insights/u9u1pu2U) (`u9u1pu2U`) on dashboard 989985, with the action "Shared or saved" (166067). Landing is a `$pageview` whose `$pathname` does not match `^/(analyze$|r/)`.
- E2E: `playwright.config.ts` builds and serves with `E2E_ENV`, whose PostHog key is `phc_e2e` on the dead host `http://127.0.0.1:9`. `e2e/posthog.ts` is the shared recorder: it routes that host and decodes each body (gzip by its magic bytes, base64 form data, or JSON). `e2e/funnel.spec.ts` and `e2e/sample-report.spec.ts` record through it, and the funnel spec orders events by timestamp. posthog-js drops events from a likely bot, so those two specs pose as a phone with its `posingAsAPhone`: a phone user agent, `navigator.webdriver` and `userAgentData` cleared. Every other spec leaves the host unrouted and runs as a likely bot, so posthog-js sends it no event.
- Checked on a preview deployment 2026-10-09 from a phone (quiz-only path): every event arrived with its expected properties, under one `distinct_id`, and none held a report id or the address.

## Edge Cases

- An encoded id (`%2Fr%2F…`) passes the mask; nothing on the site writes one.
- Ad blockers drop PostHog requests, so counts are a floor. The demand gate counts analyses from `reports`.
- PostHog keeps its first-party cookie without a consent banner (the user's choice, 2026-10-09), disclosed on `/privacy` (backlog: cookieless mode or a banner before paid promotion or a complaint).
- Sentry receives report ids (`extra.reportId`, request URLs) on purpose (the user's choice, 2026-10-09), disclosed on `/privacy`.
- Turning flags on needs the first page's URL masked first; carried to `t7-paywall-off`.

## Requirements

### Requirement: Each funnel step fires one event

Each step from landing to share SHALL be recorded by exactly one PostHog event per time the person reaches it:

| Step             | Event                                                      | Fires when                                           |
| ---------------- | ---------------------------------------------------------- | ---------------------------------------------------- |
| Landing          | `$pageview` with a path other than `/analyze` and `/r/:id` | a site page is shown                                 |
| Flow start       | `$pageview` with path `/analyze`                           | the flow opens, on the guide or on the camera        |
| Photo checked    | `photo_checked`                                            | as `capture-flow` requires                           |
| Quiz done        | `quiz_completed`                                           | the person leaves the last question with an answer   |
| Result           | `analysis_result`, `quiz_no_result` or `analysis_failed`   | as `season-reveal` requires; `analysis_failed` below |
| Report asked for | `report_requested`                                         | the person chooses "Get my full report"              |
| Email given      | `email_submitted`                                          | the address is stored and the report opens           |
| Report opened    | `$pageview` with path `/r/:id`                             | a report page is shown                               |
| Shared or saved  | `share_tapped`, `share_card_downloaded`, `palette_saved`   | below                                                |
| Premium interest | `premium_tapped`                                           | interest is recorded                                 |

An event SHALL fire from the person's action or from the outcome it reports, never from a render: showing a step again, or rendering it twice, SHALL NOT fire it again. With PostHog off, no event SHALL be sent and every step SHALL work the same. The flow has no consent step, so no `consent_answered` event SHALL be sent.

#### Scenario: From landing to the report

- **WHEN** a person opens the landing page, starts the flow, uploads a photo that passes, answers the quiz, gets a result, chooses "Get my full report" and gives an address
- **THEN** PostHog receives, in order, `$pageview` (`/`), `$pageview` (`/analyze`), `photo_checked`, `quiz_completed`, `analysis_result`, `report_requested`, `email_submitted` and `$pageview` (`/r/:id`), each once, and no `consent_answered`

#### Scenario: Starting on the camera

- **WHEN** a person taps "Take a selfie" on the landing and the flow opens on the camera
- **THEN** PostHog receives `$pageview` (`/analyze`) exactly once, its URL still carrying `?start=camera`, and removing the `start` parameter from the address sends no second one

#### Scenario: Back to a step already seen

- **WHEN** the person goes Back from the email step to the reveal and forward again with "Get my full report"
- **THEN** `report_requested` fires a second time, for the second tap, and `analysis_result` does not

#### Scenario: PostHog off

- **WHEN** the flow runs without a PostHog key
- **THEN** no request reaches PostHog and the person reaches the report as before

### Requirement: The email event never carries the address

`email_submitted` SHALL fire once per sent address that opens the report, a report that already has its 3 addresses included, and SHALL carry no properties of its own. It SHALL NOT fire for an address refused on the device or a failed send. It SHALL NOT carry the address or any part of it, its domain included.

#### Scenario: A valid address

- **WHEN** a person sends a valid address and the report opens
- **THEN** one `email_submitted` event is sent and no property holds the address or its domain

#### Scenario: A typo

- **WHEN** a person sends an address the device refuses
- **THEN** no `email_submitted` event is sent

### Requirement: Share and save events carry how they ended

- `share_tapped` SHALL fire on each tap of "Share my season" or the header's "Share", with `place` (`header` or `actions`) and `outcome`: `shared` when the share sheet completed, `panel` when the share panel opened instead, `cancelled` when the person closed the share sheet.
- `share_card_downloaded` SHALL fire on each tap of a share panel's Download, with `ratio` (`story` or `post`).
- `palette_saved` SHALL fire when "Save my palette" saves the image, with `method` (`share-sheet` or `download`). A cancelled share sheet SHALL send nothing.
- `premium_tapped` SHALL fire once interest is recorded, and SHALL NOT fire for a failed tap.

A tap that is ignored because a share is already open SHALL send nothing.

None of them SHALL carry the report id or the address.

#### Scenario: Sharing from a phone

- **WHEN** a person taps "Share my season" on a phone whose share sheet accepts files and completes the share
- **THEN** one `share_tapped` event is sent with `place` `actions` and `outcome` `shared`

#### Scenario: Sharing from a laptop

- **WHEN** a person taps "Share my season" in a browser that cannot share files, then "Download" under the post card
- **THEN** `share_tapped` is sent with `outcome` `panel`, then `share_card_downloaded` with `ratio` `post`

#### Scenario: Saving by download

- **WHEN** a person taps "Save my palette" in a browser that cannot share files
- **THEN** one `palette_saved` event is sent with `method` `download`

#### Scenario: A failed Premium tap

- **WHEN** the interest route fails
- **THEN** no `premium_tapped` event is sent

#### Scenario: A double tap sends one event

- **WHEN** a person taps "Share my season" twice at once on a phone whose share sheet accepts files, and completes the share
- **THEN** one `share_tapped` event is sent, with `outcome` `shared`

### Requirement: No report id reaches PostHog

Before any event leaves the browser, every `/r/<report id>` in any of its properties, nested ones included (the page URL, path, referrer, previous page, initial URL and referrer, and the clicked element's text and attributes), SHALL be replaced by `/r/:id`, and `/api/face/<report id>` and `/api/reports/<report id>` likewise by `/api/face/:id` and `/api/reports/:id`. This SHALL hold for every event, automatic ones included. No other request to PostHog SHALL carry a report id: while the flags request would send the first page's URL outside this mask, the app SHALL NOT send it.

#### Scenario: A page view of a report

- **WHEN** a report page is shown
- **THEN** PostHog receives a `$pageview` whose URL and path end in `/r/:id`, and no property holds the report id

#### Scenario: An automatic event with the id in an element

- **WHEN** an autocaptured click's element text or attributes hold `seasonly.me/r/<id>`
- **THEN** the event is sent with `seasonly.me/r/:id` in their place

#### Scenario: Leaving the report for the landing page

- **WHEN** a person goes from a report to the landing page
- **THEN** the landing page's `$pageview` has the previous page path `/r/:id`

### Requirement: No person is identified

The app SHALL NOT identify a person to PostHog, nor set person properties, from an address, a report or anything else. Events stay with PostHog's anonymous id.

#### Scenario: After the email step

- **WHEN** a person gives an address and opens the report
- **THEN** no `$identify` or `$set` event is sent, and the following events keep the same anonymous id

### Requirement: The funnel is saved in PostHog

The PostHog project SHALL hold a funnel insight "Landing to share" on the Seasonly dashboard. Its steps SHALL be those of "Each funnel step fires one event" from Landing to Shared or saved, with:

- Photo checked as any `photo_checked`, since a quiz-only result follows two failed checks;
- no Consent step, since the flow no longer has one;
- Result as an `analysis_result` with the outcome `result`;
- Shared or saved as one action: `share_tapped` with the outcome `shared`, `share_card_downloaded` or `palette_saved`.

It SHALL be filtered to the host `seasonly.me`, with test accounts filtered out. Premium interest and failed analyses are read beside it, not as steps.

**Unenforced:** the insight is a setting in the PostHog project, not app behavior; it is made and checked by hand through the PostHog connector, and its link is recorded in the change's tasks.

#### Scenario: Reading the funnel

- **WHEN** the dashboard is opened
- **THEN** "Landing to share" shows each step's conversion for production traffic only, with no Consent step

### Requirement: The flow's events carry only their outcome

- `quiz_completed` SHALL carry `quiz_only`: true when no photo will be sent.
- `analysis_failed` SHALL fire when the analysis request fails or times out while the person is still waiting for it, and SHALL carry `quiz_only` and `blocked`: true when the analyze route answered 403 (the bot check refused the browser), false for any other failure. It SHALL NOT fire when the person leaves the analyzing step by Back.
- `report_requested` SHALL carry `quiz_only`.

None of them SHALL carry the answers, the image, the season's text or the report id.

#### Scenario: The analysis times out

- **WHEN** the analysis request gets no answer within the client's limit
- **THEN** one `analysis_failed` event is sent and the error step is shown

#### Scenario: Back while analyzing

- **WHEN** the person goes Back while the analysis is running
- **THEN** no `analysis_failed` event is sent

#### Scenario: A refused browser

- **WHEN** the analyze route answers 403
- **THEN** one `analysis_failed` event is sent with `blocked: true`, and the blocked screen is shown

#### Scenario: A server error is not a refusal

- **WHEN** the analyze route answers 500
- **THEN** one `analysis_failed` event is sent with `blocked: false`

### Requirement: The quiz page reports its result without the answers

The quiz page SHALL send one `quiz_page_completed` event each time the person chooses "See my result" with the last question answered. Its only property SHALL be `result`: the family (`spring`, `summer`, `autumn` or `winter`) when there is one, else the no-result reason (`no-answers` or `answers-cancel`). It SHALL NOT carry the answers. Showing a result again from the browser's history or a reload SHALL NOT send it again. The hand-off to the photo needs no event of its own: it is the `/analyze` `$pageview` whose URL still carries the four answer parameters, as the camera link's pageview still carries `?start=camera`. A flow opened with the quiz page's answers SHALL NOT send `quiz_completed`, since its quiz is not shown.

#### Scenario: A result on the quiz page

- **WHEN** a person answers blue veins, silver jewelry, burns rarely tans and blonde hair, and chooses "See my result"
- **THEN** PostHog receives one `quiz_page_completed` with `result: "summer"` and no other property

#### Scenario: A no-result on the quiz page

- **WHEN** a person answers "Hard to tell" four times and chooses "See my result"
- **THEN** PostHog receives one `quiz_page_completed` with `result: "no-answers"`

#### Scenario: The result shown again

- **WHEN** a person on the result goes to `/analyze` and comes Back to the result, or reloads it
- **THEN** no second `quiz_page_completed` is sent

#### Scenario: From the quiz page to the photo

- **WHEN** a person chooses "Add a selfie for your exact season" and a photo then passes
- **THEN** PostHog receives `$pageview` (`/analyze`) once, its URL carrying the four answers, then `photo_checked` and `analysis_result`, and no `quiz_completed`

### Requirement: A palette saved from a season page has its own event

`season_palette_saved` SHALL fire when "Save the palette image" on a season page saves the image, with `method`: `share-sheet` when the share sheet took it, `download` when it was downloaded. A tap SHALL send at most one, and a closed share sheet SHALL send nothing. It SHALL carry no other property of its own.

It is not a funnel step: a season page SHALL NOT send `palette_saved`, which stays the report's.

#### Scenario: Saved through the share sheet

- **WHEN** a person taps "Save the palette image" on a season page and the share sheet takes the image
- **THEN** one `season_palette_saved` event is sent with `method` `share-sheet`, and no `palette_saved`

#### Scenario: Saved by download

- **WHEN** a person taps the link in a browser that cannot share files, or before the image is ready
- **THEN** one `season_palette_saved` event is sent with `method` `download`

#### Scenario: The share sheet is closed

- **WHEN** a person taps the link and closes the share sheet
- **THEN** no `season_palette_saved` event is sent
