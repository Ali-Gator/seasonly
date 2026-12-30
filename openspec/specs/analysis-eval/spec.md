# analysis-eval Specification

## Purpose

Measures the analysis core on a labeled set of real photos: how often one person's photos in different light give the same season, how often a usable photo is wrongly rejected and a bad one let through, and how the vision model's verdicts compare with the labels. It records those numbers as a baseline that CI holds every change to the analysis to.

## Public Interface

```typescript
// evals/manifest.ts
export const EXPECTS: readonly ["pass", "no-face", "dark", "tint", "filter", "several-faces"];
export type EvalPhoto = {
  file: string; person: string; season: SeasonSlug; light: string; // as before
  source?: string; sha256?: string; license?: string; author?: string; expect?: Expect;
  holdout?: true; // the same on every photo of a person
};
export function manifestProblems(value: unknown): string[];
export const expectOf: (photo: EvalPhoto) => Expect; // "pass" when absent

// evals/metrics.ts — pure
export function metricsOf(outcomes: readonly PhotoOutcome[]): { metrics: Metrics; people: PersonRow[] };
// PhotoOutcome.traits?: Traits (set for a pass, never written); Metrics.traitSpread: Traits | null
// evals/results.ts: Results.metrics (tuning set, gated), Results.holdout (Metrics | null, reported)

// evals/gate.ts
export function inputFiles(root: string): string[]; // git-tracked hashed files, sorted
export function hashInputs(files: { path: string; content: string }[], mediapipe: string): string;
export function gateProblems(results, baseline: Baseline, inputsHash: string): string[];

// evals/pipeline.ts — the Node stage
export async function runPhotos(photos, { photosDir, cacheDir, version, extract, check? }): Promise<{ outcomes; report }>;
// evals/extract.ts — the browser stage
export const EXTRACTOR_VERSION: string; // MediaPipe version + hash of the extractor, the app's faces.ts and its constants
export function createExtractor(): { extract: Extractor; close(): Promise<void> };
// evals/run.ts — eval:run's body; never imports extract.ts
export async function measure({ manifest, photosDir, cacheDir, resultsPath, fetchImpl?, fetchOptions?: { sleep? }, extractorVersion, createExtractor }): Promise<Results>;
// fetches first; the extractor factory is called only after the fetch succeeds

// evals/vision.ts — eval:vision's tally, pure
export function tallyVerdicts(photos: { file; expect; verdict }[]): { sent: number; usable: Record<string, number>; severalFaces: Record<string, number> };
// usable: expect "pass"; severalFaces: expect "several-faces"
```

| Command            | Runs                                                   | Needs photos | Where                       |
| ------------------ | ------------------------------------------------------ | ------------ | --------------------------- |
| `pnpm eval:fetch`  | `node evals/fetch.ts`                                  | no           | local, and CI weekly        |
| `pnpm eval:run`    | `vitest.config.eval-run.ts`, `evals/**/*.run.ts`       | yes          | local, and CI weekly        |
| `pnpm test:eval`   | `vitest.config.eval.ts`, `evals/**/*.eval.ts`          | no           | CI                          |
| `pnpm eval:vision` | `vitest.config.smoke.ts`, `eval-vision.smoke.ts`, paid | yes          | local, approved by the user |

Committed: `evals/manifest.json`, `results.json`, `baseline.json`, `vision-results.json`. Git-ignored: `evals/photos/` and its `.cache/` (MediaPipe output, crops, `report.json`).

## Behavior

`eval:fetch` (and `eval:run`'s fetch) pauses 1 s between downloads. A 429 waits its `Retry-After` (seconds or an HTTP date), capped at 60 s and never under the 1 s pause, or a 5 s backoff doubling per attempt without one, for up to 4 retries.

`eval:run` fetches missing photos, then for each photo reads the cached MediaPipe output, keyed by the photo's SHA-256 and `EXTRACTOR_VERSION`, or extracts it in headless Chromium: decode with EXIF orientation, scale to the app's `MAX_SIDE`, detect up to two faces, search in parts when there are none, segment the hair, and crop the largest face as the app does. The page only runs MediaPipe and the canvas; Node computes the parts and merges their faces with the app's own `searchParts` and `mergeParts`. The cache holds the merged faces, so `EXTRACTOR_VERSION` hashes the source of `faces.ts` too: any edit to that file extracts every photo again. Node then runs the app's `pickFace`, `checkPhoto`, and for a pass `classify` on the traits the check returned, with no answers. Each usable photo that passes is also checked darkened (× 0.35), warm-cast (R × 1.15, B × 0.7) and grayscale (Rec. 709 luma). Metrics are rounded to four decimals.

The input hash covers the core's sampling, photo-check, classifier and palettes sources and its index, the app's `faces.ts`, `photo.ts` and `mediapipe.ts`, `evals/*.ts` (not tests), `manifest.json`, and the pinned MediaPipe version. Only git-tracked files count. The gate (`pnpm test:eval`, on every push) compares agreement, accuracy and the catch rate (higher is better) and the false-reject rate (lower is better) with the baseline at tolerance 0.

Measured on 2026-10-13 (34 people, 180 photos: 10 light, 12 medium, 12 deep; 8 new people held out by every second person per skin band, sorted by surname), after `backlog-1` replaced the second photo of two same-shoot pairs (p22/5, p26/2) with photos from other shoots and then changed the eye-white measure (irises left out, brightest 30%, `dark` below L* 24). Tuning set (26 people): agreement 0.5733, label accuracy 0.1765, false-reject rate 0.2269, catch rate 0.9167, trait spread temperature 0.3297, value 0.2303, clarity 0.1883. Holdout: agreement 0.55, accuracy 0.0588, false-reject rate 0.2941. The baseline was reset to the tuning figures with the user's approval when the set grew, and again after the swap, which left them at 0.5687, 0.1345, 0.2689 and 0.8812; the eye-white change raised it to the figures above. The 16-person set had measured 0.6021, 0.1806, 0.1806 and 0.8870 on 2026-10-09. The search in parts (`backlog-25`, 2026-12-30) left the four tuning figures as they were and moved the holdout to agreement 0.5396, accuracy 0.0588 and false-reject rate 0.2647, since p18/3 now passes and counts.

`eval-weekly.yml` runs `eval:fetch` and `eval:run` on Mondays and on demand, with the photos cached by the manifest and no extraction cache. `node scripts/eval-drift.ts <fresh> <committed>` then prints the table, for the log and the job summary, and exits 1 when a ratcheted tuning metric differs. The metric list is `RATCHETED` from `evals/gate.ts`.

## Edge Cases

- A Commons file replaced upstream: `eval:fetch` fails on the hash; point `source` at the versioned original or swap the photo.
- A local photo whose bytes differ from its `sha256`: `eval:run` fails naming it.
- `EVAL_MANIFEST` without `EVAL_RESULTS`: refused, so a subset never overwrites the committed results.
- A ratcheted metric missing from `baseline.json`: the gate fails.
- Any edit to a hashed file, a Prettier reflow included: the results are stale until a fresh run.
- A different machine re-extracts and may move a metric slightly. On GitHub's runner that fails the weekly run, whichever way the metric moved; lowering the baseline needs the user's approval.

## Requirements

### Requirement: The manifest records where every photo comes from

Every entry in `evals/manifest.json` SHALL carry the photo's file, person, season label and light, as before. An entry MAY also carry:

- `source`, an `https` URL the photo can be downloaded from;
- `sha256` of the downloaded bytes;
- `license`;
- `author`;
- `expect`, the check outcome the photo should get: `pass` or one of `no-face`, `dark`, `tint`, `filter` and `several-faces`.

An entry with a `source` SHALL also carry `sha256` and `license`. An entry without `expect` SHALL be read as `pass`. Every rule the manifest already has SHALL still hold: one season per person, no duplicate file, a file path of the form `<person>/<name>.<ext>`.

#### Scenario: A photo from Wikimedia Commons

- **WHEN** an entry has `source`, `sha256`, `license` and `author`, and no `expect`
- **THEN** the manifest is valid and the photo is treated as usable

#### Scenario: A source without its hash

- **WHEN** an entry has a `source` and no `sha256`
- **THEN** the manifest check reports that entry's missing `sha256`

#### Scenario: An unknown expected outcome

- **WHEN** an entry's `expect` is `blurry`
- **THEN** the manifest check reports that entry's `expect` as not one of the allowed outcomes

### Requirement: Photos are fetched, verified and never committed

`pnpm eval:fetch` SHALL download every entry whose file is missing under `evals/photos/` from its `source`, and SHALL keep it only if its SHA-256 matches the entry's `sha256`. Downloads SHALL run one at a time, with a pause between one download and the next. A download answered with HTTP 429 SHALL be retried a bounded number of times, each after the wait its `Retry-After` header asks for, capped, or after a growing backoff when it gives none; it counts as a failed download only once the retries run out. Once one download has run out of its retries, later downloads answered with HTTP 429 SHALL fail without a retry, so a source that refuses everything ends the fetch quickly. Any other failed status SHALL NOT be retried. A mismatch or a failed download SHALL fail the fetch, name the entry, and leave no file behind. Photos, and everything derived from their pixels, SHALL stay under the git-ignored `evals/photos/`.

#### Scenario: A missing photo

- **WHEN** an entry's file is absent and its source serves the bytes whose hash is recorded
- **THEN** the fetch writes the file under `evals/photos/` and reports it fetched

#### Scenario: The source changed

- **WHEN** an entry's source now serves different bytes
- **THEN** the fetch fails naming that entry, and no file is written for it

#### Scenario: Nothing to fetch

- **WHEN** every listed file is already present
- **THEN** the fetch downloads nothing

#### Scenario: Two photos to fetch

- **WHEN** two entries' files are absent
- **THEN** the fetch pauses between the first download and the second, and not before the first

#### Scenario: The source rate-limits the fetch

- **WHEN** an entry's source answers HTTP 429 with `Retry-After: 2`, then serves the recorded bytes
- **THEN** the fetch waits 2 seconds, retries, and writes the file

#### Scenario: The rate limit persists

- **WHEN** an entry's source answers HTTP 429 to every attempt
- **THEN** the fetch gives up after its retries, fails naming that entry, and no file is written for it

#### Scenario: The rate limit outlasts one entry

- **WHEN** an entry's source answers HTTP 429 to every attempt and the next entry's source answers HTTP 429 too
- **THEN** the next entry is requested once, and the fetch fails naming both

#### Scenario: A photo that is gone is not retried

- **WHEN** an entry's source answers HTTP 404
- **THEN** the fetch requests it once and fails naming that entry

### Requirement: Each photo goes through the web app's own steps

`pnpm eval:run` SHALL put each photo through the same steps the web app runs on an upload:

1. Decode it, with EXIF orientation applied, and scale it so its longer side is at most the app's limit.
2. Detect up to two faces with the app's MediaPipe version and face model. When there are none, search the photo in parts as the app does.
3. Choose the face, or report `several-faces`, as the app does.
4. Segment the hair, then run the core's `checkPhoto`.
5. For a pass, run `classify` on the traits the check returned, with no quiz answers.

The MediaPipe steps SHALL run in a browser engine, because the app runs them there. The core's steps SHALL run the repository's current code. A photo's MediaPipe output MAY be cached under `evals/photos/`, keyed by the photo's hash, the MediaPipe version and the app's rules for searching in parts. A change to the core SHALL then be re-measured without re-running the browser.

#### Scenario: A usable photo

- **WHEN** a well-lit single-face photo labeled `soft-autumn` is run
- **THEN** its outcome records no problem and the season `classify` returns for its traits with no answers

#### Scenario: A second person in the background

- **WHEN** a photo holds a second face at least the core's minimum face width at the checked size
- **THEN** its outcome is `several-faces`, as the web app would show

#### Scenario: A core change re-measured

- **WHEN** a photo-check limit changes and `eval:run` runs again on cached photos
- **THEN** the outcomes reflect the new limit and the browser step is not repeated

#### Scenario: The rules for searching in parts change

- **WHEN** any rule for searching in parts changes (when it runs, the parts, the certainty, or how the faces are merged), and `eval:run` runs again
- **THEN** every photo is extracted again

### Requirement: Agreement is measured across one person's photos

For each person with at least two usable photos that pass the check, agreement SHALL be the share of those photos whose season is the person's most frequent season. A tie SHALL be broken in favor of the person's label, then by the earlier slug. The set's agreement SHALL be the mean over those people. A person with fewer than two passing photos SHALL be listed, and left out of the mean. Family agreement SHALL be computed the same way over season families.

#### Scenario: Three of four photos agree

- **WHEN** a person's four passing photos give `soft-autumn`, `soft-autumn`, `soft-autumn` and `true-autumn`
- **THEN** that person's agreement is 0.75 and their family agreement is 1

#### Scenario: A tie

- **WHEN** a person labeled `light-summer` has passing photos giving `light-summer`, `light-spring`, `light-spring` and `light-summer`
- **THEN** their most frequent season is `light-summer` and their agreement is 0.5

#### Scenario: One photo passes

- **WHEN** only one of a person's photos passes the check
- **THEN** the person is listed as unmeasured and does not move the set's agreement

### Requirement: Accuracy is measured against the labels

Label accuracy SHALL be the share of usable photos that pass the check and whose season equals their person's label. Family accuracy SHALL be the same share over season families.

#### Scenario: Right family, wrong season

- **WHEN** a photo labeled `deep-winter` passes and is classified `true-winter`
- **THEN** it counts against label accuracy and toward family accuracy

### Requirement: The photo check is measured both ways

The eval SHALL report these rates:

- **False-reject rate:** the share of usable photos (`expect: pass`) that get any problem, broken down by problem.
- **Expected-problem rate:** for photos with another `expect`, the share that get exactly that problem.
- **Bad-variant catch rate:** each usable photo that passes is also run as three synthetic variants: darkened, given a warm color cast, and turned grayscale. These should get `dark`, `tint` and `filter` in turn. The rate is the share that gets the problem it should.

Loosening a limit therefore cannot lower false rejects without the cost showing up in the catch rate.

#### Scenario: A usable photo rejected as dark

- **WHEN** a usable photo gets `dark`
- **THEN** the false-reject rate counts it, under `dark`

#### Scenario: The grayscale variant

- **WHEN** a usable photo's grayscale variant gets `filter`
- **THEN** that variant counts as caught

#### Scenario: A usable photo's variant that passes

- **WHEN** a usable photo's darkened variant passes the check
- **THEN** that variant counts as missed

### Requirement: Results are recorded with the inputs they came from

`eval:run` SHALL write `evals/results.json`. The file SHALL hold:

- the tuning set's metrics (`metrics`) and the holdout's metrics (`holdout`, null without a holdout), each with its trait spread;
- a table per person: person, label, whether they are held out, and each photo's outcome and season;
- the counts of photos, people and variants;
- a hash of every input the results depend on: the core's checking, sampling, classifying and palette source, the app's face-choice code, the eval's own code, the manifest and the MediaPipe version.

It SHALL hold no pixels, landmarks, masks, crops or color measurements of any photo, and no trait of any single photo. A run SHALL fetch before it extracts, and SHALL fail, before extracting any photo and writing anything, if any listed photo is missing after fetching.

#### Scenario: A run on the full set

- **WHEN** `eval:run` completes
- **THEN** `results.json` holds the metrics, the holdout metrics, the per-person table and the input hash, and no pixel, landmark, color value or single photo's trait

#### Scenario: A photo cannot be had

- **WHEN** a listed photo is absent and its fetch fails
- **THEN** `eval:run` fails naming it before extracting any photo, and `results.json` is unchanged

### Requirement: A holdout set judges what the rest tuned

A manifest entry MAY carry `holdout: true`. Every photo of one person SHALL carry the same `holdout` value. An entry whose `holdout` is anything but `true` or absent SHALL be reported by the manifest check.

`eval:run` SHALL compute the metrics twice: once over the people without `holdout` (the tuning set) and once over the holdout people. The tuning set's metrics SHALL be the ones `results.json` records as `metrics` and the ones CI holds to the baseline. The holdout's metrics SHALL be recorded as `holdout`, reported only and never ratcheted, so no change is tuned against them. With no holdout people, `holdout` SHALL be null.

A person SHALL be put in the holdout when they join the set, by a rule fixed before their photos are first run, and SHALL never be moved out of it because of a result.

#### Scenario: Two people, one held out

- **WHEN** person `p17` has `holdout: true` on every photo and `p18` has none
- **THEN** `metrics` is computed from `p18`'s photos alone and `holdout` from `p17`'s alone

#### Scenario: A person split across both sets

- **WHEN** one of `p17`'s photos has `holdout: true` and another has none
- **THEN** the manifest check reports `p17`'s `holdout` as inconsistent

#### Scenario: No holdout

- **WHEN** no entry has `holdout`
- **THEN** `metrics` covers every person and `holdout` is null

### Requirement: Trait spread is measured across one person's photos

For each person with at least two usable photos that pass the check, the eval SHALL compute the population standard deviation of each trait (temperature, value, clarity) across those photos. The set's trait spread SHALL be the mean of each over those people, rounded to four decimals, and null when no person is measured. It SHALL be recorded beside the other metrics, in `metrics` and in `holdout`. It is reported only and not ratcheted. No per-photo trait SHALL be written to `results.json`.

#### Scenario: Two photos

- **WHEN** a person's two passing photos have temperature 0.2 and 0.6, value 0 and 0, and clarity 0.1 and 0.1
- **THEN** that person's spread is temperature 0.2, value 0 and clarity 0

#### Scenario: One passing photo has no spread

- **WHEN** only one of a person's photos passes the check
- **THEN** that person does not move the set's trait spread

### Requirement: CI fails a stale or worse result

`pnpm test:eval` SHALL run without photos, and therefore in CI. It SHALL fail in either case:

- `results.json`'s input hash differs from the hash of the inputs as committed. The analysis or the set changed without a fresh run.
- Any ratcheted metric in `results.json` is worse than in `evals/baseline.json`.

The ratcheted metrics are agreement, label accuracy, the false-reject rate (lower is better) and the bad-variant catch rate. With an empty set, every metric SHALL be null and the check SHALL pass.

#### Scenario: A sampling change without a run

- **WHEN** a commit changes a sampling constant and leaves `results.json` as it was
- **THEN** `test:eval` fails, saying the results are stale and `eval:run` must be run

#### Scenario: Agreement drops

- **WHEN** a fresh `results.json` has agreement 0.70 and `baseline.json` has 0.72
- **THEN** `test:eval` fails naming agreement, with both values

#### Scenario: Fewer false rejects

- **WHEN** a fresh `results.json` has a false-reject rate of 0.10 and the baseline has 0.15, and every other metric is at least the baseline
- **THEN** `test:eval` passes

#### Scenario: An empty set

- **WHEN** the manifest lists no photos and `results.json` and `baseline.json` hold null metrics with the matching hash
- **THEN** `test:eval` passes

### Requirement: Lowering the baseline needs the user's approval

`evals/baseline.json` SHALL be raised to a fresh result's numbers when a change improves on it. It SHALL be lowered only with the user's approval, given in the conversation for that change and recorded in the change's tasks.

**Unenforced:** who approved an edit is not visible to a mechanical check; review catches it, as for edits to existing tests.

#### Scenario: A change that trades metrics

- **WHEN** a tuning change raises agreement but lowers the catch rate
- **THEN** the change does not merge until the user approves the lower catch rate and the baseline is lowered with that note

### Requirement: The paid vision run happens only on request

`pnpm eval:vision` SHALL send each photo's face crop, cropped as the web app crops it, to the report-text vision call. The call's daily slot SHALL be stubbed. The run SHALL write `evals/vision-results.json`, which holds:

- the count of each verdict for usable photos;
- the count of each verdict for photos expected to show several faces;
- each photo's verdict.

It holds no text the model wrote about a person. No unit, eval or E2E run SHALL make this call: its file SHALL match no glob of `test:unit`, `test:eval` or `test:e2e`. It SHALL run only after the user approves the spend.

#### Scenario: The test suites

- **WHEN** `pnpm test:unit` and `pnpm test:eval` run with an AI Gateway key in the environment
- **THEN** no vision call is made

#### Scenario: A usable photo the model rejects

- **WHEN** the model returns `several-faces` for a photo with `expect: pass`
- **THEN** `vision-results.json` counts it among the usable photos' `several-faces` verdicts

### Requirement: The weekly run fails when it disagrees with the committed result

Once a week, and on demand, CI SHALL run the eval on the real photos and compare the metrics with the committed `results.json`. The job SHALL fail when any ratcheted tuning metric differs from the committed one, in either direction, at the four decimals the results carry. A metric missing from one side SHALL count as a difference. The failure SHALL name each metric with both values.

The job's summary SHALL show the ratcheted metrics and the pass rate for the tuning set and the holdout. A difference in the holdout or in the pass rate SHALL be shown and SHALL NOT fail the job.

#### Scenario: The fresh run agrees

- **WHEN** the four ratcheted tuning metrics equal the committed ones and the tuning pass rate is 0.6831 against 0.6761
- **THEN** the job passes, and its summary shows the pass rate's difference

#### Scenario: A ratcheted metric moved

- **WHEN** the fresh tuning agreement is 0.5813 and the committed one is 0.5733
- **THEN** the job fails naming agreement, with both values

#### Scenario: Only the holdout moved

- **WHEN** a holdout metric differs and every ratcheted tuning metric is equal
- **THEN** the job passes, and its summary shows the holdout's difference

### Requirement: The weekly run extracts every photo afresh

The weekly run SHALL extract every photo's MediaPipe output itself. It SHALL NOT restore an extraction from an earlier run, because a cached one hides a change in the browser, the runner or the model files. The photos MAY come from a cache keyed by the manifest.

**Unenforced:** no test reads the workflow file; the phase review checks it.

#### Scenario: Two runs with the same photos

- **WHEN** the weekly job runs twice with no change to the manifest
- **THEN** the second run reuses the cached photos and extracts every one of them again
