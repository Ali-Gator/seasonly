## MODIFIED Requirements

### Requirement: The face route serves a stored crop and nothing else

`GET /api/face/<report id>` SHALL answer the stored crop as `image/jpeg` with `Cache-Control: private, no-store`, so no browser or CDN keeps a copy past the crop's deletion. An id that is not 22 URL-safe base64 characters SHALL answer 404 without reaching the store. An id with no stored crop SHALL answer 404. A store error SHALL answer 500 and be reported to Sentry. A download still running after 4 s SHALL be cancelled and count as a store error, so the report shows its two colors instead of waiting.

#### Scenario: A stored crop

- **WHEN** `/api/face/<id>` is requested for a report whose crop is stored
- **THEN** it answers 200, `image/jpeg`, `Cache-Control: private, no-store`, and the crop's bytes

#### Scenario: A malformed id

- **WHEN** the face route receives the id `../reports` or `short`
- **THEN** it answers 404, and the store is not called

#### Scenario: No crop

- **WHEN** `/api/face/<id>` is requested for a quiz-only report, an unknown id or a deleted crop
- **THEN** it answers 404

#### Scenario: The crop download hangs

- **WHEN** the store has not finished sending the crop after 4 s
- **THEN** the download is cancelled, the route answers 500, and Sentry receives the timeout

### Requirement: The outline route serves a stored outline and nothing else

`GET /api/face/<report id>/mask` SHALL answer the stored outline as `image/png`, with `Cache-Control: private, no-store` and `X-Robots-Tag: noindex`. An id that is not 22 URL-safe base64 characters SHALL answer 404 without reaching the store. A report with no stored outline SHALL answer 404, whether it never had one or it was deleted. A store error SHALL answer 500 and be reported to Sentry. A download still running after 4 s SHALL be cancelled and count as a store error.

#### Scenario: A stored outline

- **WHEN** `/api/face/<id>/mask` is requested for a report whose outline is stored
- **THEN** it answers 200, `image/png`, `Cache-Control: private, no-store`, and the outline's bytes

#### Scenario: A malformed outline id

- **WHEN** the outline route receives the id `../reports` or `short`
- **THEN** it answers 404, and the store is not called

#### Scenario: No outline

- **WHEN** `/api/face/<id>/mask` is requested for a report stored without an outline, an unknown id or a deleted outline
- **THEN** it answers 404

#### Scenario: The outline download hangs

- **WHEN** the store has not finished sending the outline after 4 s
- **THEN** the download is cancelled, the route answers 500, and Sentry receives the timeout
