## ADDED Requirements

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
