## Context

Why: proposal.md. Each open item had its own read-only investigator; PostHog, Sentry and claude.ai gave the evidence for the watch items.

| Id                          | Lane   | Why                                                                       |
| --------------------------- | ------ | ------------------------------------------------------------------------- |
| BL-137                      | B, C   | what to disclose is the user's call, and the page's copy is on the canvas |
| BL-135                      | A      | one number in an exempt config file; no test file changes                 |
| BL-136                      | B      | edits existing tests                                                      |
| BL-104                      | B      | closing it before the 50 passes it asked for is the user's call           |
| BL-34                       | retire | the re-check it waited for passed                                         |
| BL-32, BL-33, BL-51         | D      | 2 of about 20 people; no sign of abuse; about 40 of 50 photo checks       |
| BL-13, BL-39, BL-50, BL-102 | D      | need more labeled people or photos                                        |
| BL-54                       | D      | 1,000 TikTok followers                                                    |

## Members

### BL-137: the PostHog row says what PostHog receives

In `SERVICES`, `apps/web/src/app/(site)/privacy/page.tsx`, the second field of the "PostHog, EU" row takes the copy under "Design". "up to 7 years." stays. "Last updated" becomes the day the change ships; `/terms` keeps its date. Nothing about collection changes.

**What PostHog gets today** (project 290879, host `seasonly.me`, read 2027-01-01):

- **Quiz answers.** Automatic click capture records the option tapped: 383 events from 18 people on `/analyze` and 116 from 8 people on `/color-analysis-quiz` since 2026-10-12. Two more ways exist in the code with no production event so far: the quiz page's hand-off address (`/analyze?veins=…`), which the `analytics` spec describes, and `quiz_no_result`, which carries `answers` on purpose.
- **Season:** `analysis_result` carries it.
- **Photo check's outcome:** `photo_checked` carries the problem, the face width and count, the source, the outline's outcome, and the skin and eye-white colors measured from the photo, as Lab numbers (`skin_lab`, `eye_white_lab`). Never the photo.
- **Where the visitor came from:** the referring site and campaign tags such as `utm_source`. 161 of 521 page views carry an outside site. The report ids in them are masked.
- **Browser, device, system and approximate location:** PostHog adds them to events, the location down to city and postal code.

Checked and not collected: session recording is off with no recordings stored, and PostHog drops the IP address after it works out the location (`anonymize_ips`; no event carries `$ip`). No other page or the plugin's listing says that answers stay out of the analytics.

The `analytics` spec's sentences that certain events do not carry the answers stay true: they are about those events.

### BL-135: 30 seconds for a unit test

`testTimeout` in `vitest.config.ts` goes from `15_000` to `30_000`. Its comment says PGlite starts per test, which is true of two of the six database test files; the other four start it in `beforeAll`, which already has 30 seconds. The comment is corrected.

- Starting PGlite takes about 0.8 to 0.9 s on an idle machine and was more than 90 % of these tests' time. With all six files at once at a load of 3 to 5 it took up to 4.9 s. The failing run had a load of 34.
- **Limit of the evidence:** 30 s is twice the limit that failed, and was not proven at a load of 34.
- **Not chosen:** one database per file edits existing tests and lets one test's rows reach the next; a stored snapshot is about 40 MB; fewer workers slow every run; a project of its own is more config for the same number.

### BL-136: 30 seconds where a test waits for the real models

`toBeVisible({ timeout: 30_000 })`, the form lines 183 and 204 of `analysis-flow.spec.ts` already use, on the wait for "Question 1 of 4" after a photo upload, in six places:

| File                          | Line | Where                                     |
| ----------------------------- | ---- | ----------------------------------------- |
| `e2e/analysis-flow.spec.ts`   | 60   | loop over the answers, first pass only    |
| `e2e/analysis-flow.spec.ts`   | 118  | first upload                              |
| `e2e/analysis-flow.spec.ts`   | 136  | second upload, after the reload           |
| `e2e/analysis-flow.spec.ts`   | 336  | `sentParts`                               |
| `e2e/funnel.spec.ts`          | 76   | `answerQuiz`, first pass of its loop only |
| `e2e/report-delivery.spec.ts` | 43   | `toReveal`, first pass of its loop only   |

Also `test.setTimeout(90_000)` in "asks for a retake of a photo with no face, sending nothing" (`analysis-flow.spec.ts:82`): its 30 s wait can never run out, because the test's own default limit is 30 s too. Every test behind the six waits already has 90 s.

- **Left alone:** `analysis-flow.spec.ts:209` and `quiz-page.spec.ts:53` and `:102` wait for the same words with no model behind them. `toBeLessThan(30_000)` at `analysis-flow.spec.ts:78` is the product's own promise, so that test still fails when the whole flow takes longer.
- **What longer waits do not fix:** a model download that fails, and an outline that misses the 3 s limit, which the `mask` assertion at line 351 would report.
- **Not chosen:** a longer limit for every assertion in `playwright.config.ts`. A real failure would then take six times as long to show.
- It never failed CI: 194 e2e runs, 182 passed, 12 cancelled, none failed.

### BL-104: the wait stays at 3 seconds

`PERSON_WAIT_MS` does not change. From 2026-10-29 to 2026-12-30, 28 of 28 production passes that carry the outcome were `made`, from 15 people: median 42 ms, 27 within 152 ms, one 2,044 ms. Nobody was cut off, and a limit under about 2 s would have cost that one person the cut-out. The sentence in the `capture-flow` Behavior section that waits for this evidence gets the evidence.

### BL-34: the re-check passed

2027-01-01, claude.ai in the user's account, the listed connector in place of the old custom one, a fresh chat per prompt:

| Prompt                                                                                                                | Result                                               |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| "Am I a summer or a winter? Blue veins, silver looks better on me, I burn and rarely tan, and my hair is dark brown." | tool called, Winter card, no "Use"                   |
| "I have natural red hair and I burn in the sun. Which colors suit me?"                                                | tool called, Spring card, no "Use"                   |
| "Help me find my seasonal color palette."                                                                             | Claude waited for the user's reply, then Winter card |

The user finished the third chat; their screenshot shows the card, not the steps before it. The account's memory of this project may have helped, and the result cannot say whether the listing or the sentence `backlog-24` added did it. The bullet asks for a sharper description only if Claude still skips the call, and it does not.

**Corrections to the bullets**

- BL-135: "either edits existing tests" is wrong. The limit is in `vitest.config.ts`.
- BL-136: "three more waits" in `analysis-flow.spec.ts` are right, and one more test there has a wait its own limit cuts short.
- BL-104: it sits under Privacy, but a late outline only leaves the draping preview without its cut-out.

## Design

**BL-137, MVP canvas version 96** (1798810912-9d3f), edited in place by the agent: boards "20 Legal page · /privacy and /terms" at 375 (`Legal.dc.html`) and 1280 (`Legal-1280.dc.html`), light, the PostHog row only.

- **Gets:** Anonymous steps through the site, including your quiz answers, your photo check's outcome, the skin and eye-white colors measured from your photo, and your season. Also the site or link you came from, your browser, your device and your approximate location, worked out from your IP address. Report ids are hidden, and it gets no email address. It sets one first-party cookie.
- **Kept:** up to 7 years.

**Approved:** Oleg, 2027-01-01, through the wording in Decisions 2 and 6

## Decisions

### Decision 1: BL-137, stop sending the answers, or say so

- **Options:** stop click capture on the quiz and fix the page; stop only; fix the page only.
- **Trade-off:** stopping sends less data and needs an edit to an existing test. Fixing the page keeps the analytics as they are and makes the policy true.
- **Recommendation:** stop and fix the page.
- **Answer:** only fix the page (user, 2027-01-01). Collection stays, so `e2e/funnel.spec.ts:328` is not edited.

### Decision 2: BL-137, the wording and the canvas

- **Options:** the full list, in the wording under "Design"; the same row without the browser, device and location. The agent edits the canvas in place, or the user does.
- **Recommendation:** the full list, edited by the agent.
- **Added later:** the first wording left out the site or link a visitor came from, which a last check found. Options: add it, or keep the text. Recommendation: add it.
- **Answer:** the full list, with the site or link added, and the agent edits the canvas (user, 2027-01-01).

### Decision 3: BL-136, editing existing tests

- **What changes:** the six waits and the one test limit in the table above. No assertion changes.
- **Options:** approve; leave them, and a slow download fails a run now and then.
- **Recommendation:** approve.
- **Answer:** approve (user, 2027-01-01).

### Decision 4: BL-104, close it now or wait for 50 passes

- **Options:** keep 3 s and close; wait for 50 passes.
- **Trade-off:** 28 passes cannot show a rare late outline, but a late one costs only the cut-out in the draping preview. 22 more would hardly change the answer, and late cases are still recorded.
- **Recommendation:** keep 3 s and close.
- **Answer:** keep 3 s and close (user, 2027-01-01).

### Decision 5: BL-34, the re-check

- **Options:** the agent runs it in the user's Chrome; the user runs it; drop the item; leave it parked.
- **Recommendation:** the agent runs it.
- **Answer:** the agent runs it (user, 2027-01-01). The user swapped the connector and finished the third chat.

### Decision 6: BL-137, the colors measured from the photo

- **Found by:** the review of the finished branch. `photo_checked` also carries `skin_lab` and `eye_white_lab`; the list above missed them, so the wording of Decision 2 left them out.
- **Options:** name them in the row; stop sending them, which edits an existing test and takes the data BL-51 waits for; ship the wording of Decision 2 and log the gap.
- **Recommendation:** name them, since collection stays (Decision 1).
- **Answer:** name them (user, 2027-01-01).
