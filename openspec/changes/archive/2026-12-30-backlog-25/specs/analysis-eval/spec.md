## MODIFIED Requirements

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
