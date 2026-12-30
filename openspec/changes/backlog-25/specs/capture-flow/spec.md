## ADDED Requirements

### Requirement: A photo with no face at first look is searched in parts

When the whole photo gives no face and is large enough for a measurable face to be missed, the check SHALL look again in overlapping parts of it before it reports that there is no face. The parts SHALL cover the whole photo, and SHALL overlap enough that a face the first look can miss lies whole in at least one of them. When the first look finds a face, the parts SHALL NOT be searched.

The search in parts SHALL ask for more certainty than the first look, so that a hand or a bare shoulder is not taken for a face.

#### Scenario: A small face in a large photo

- **WHEN** the first look at a 960 × 1280 photo finds nothing, and one part holds a face 130 px wide
- **THEN** the photo is checked with that face, at its place in the whole photo

#### Scenario: A face at first look

- **WHEN** the first look finds a face
- **THEN** no part is searched

#### Scenario: No face in any part

- **WHEN** neither the first look nor any part finds a face
- **THEN** the check reports `no-face` with a face count of 0

#### Scenario: A photo too small to search

- **WHEN** a 600 × 800 photo gives no face at first look
- **THEN** no part is searched, and the check reports `no-face`

### Requirement: A face found in parts is a face of the whole photo

A face found in parts SHALL be treated as one found at first look: placed at its position in the whole photo, checked, counted and cropped the same way. One face found in two parts SHALL count once. A face cut by the edge of a part, and not by the edge of the photo, SHALL be left out, since a neighboring part holds it whole.

#### Scenario: One face in two parts

- **WHEN** two overlapping parts both hold the same face
- **THEN** the face count is 1

#### Scenario: Two people found only in parts

- **WHEN** the first look finds nothing, and the parts hold two different faces, each 130 px wide
- **THEN** the check reports `several-faces`

#### Scenario: A face cut by the edge of a part

- **WHEN** a part's edge inside the photo cuts a face, and a neighboring part holds it whole
- **THEN** only the whole one is used

#### Scenario: A face cut by the edge of the photo

- **WHEN** a face found in a part runs past the edge of the photo
- **THEN** it is kept, and the check reports `no-face`

## MODIFIED Requirements

### Requirement: Every photo is checked on the device before anything is uploaded

A taken or uploaded photo SHALL be checked in the browser: face landmarks, the face count, and the core photo check. Exactly one outcome SHALL follow:

- **Fails:** a retake screen with the heading "Let’s retake this one", the photo as taken, the problem's title and message as a danger note, its retake tip as a note with the tip's icon, and two actions: "Retake photo" and "Upload a different photo".
- **Passes:** the quiz's first question. If every question was already answered in this visit, the analysis starts instead. No step asks the person to agree before the quiz.

A checked photo's type SHALL carry its traits and its face crop exactly when it passes, so a pass can never reach the flow without the photo it uploads.

#### Scenario: A photo with no face

- **WHEN** a photo with no face is uploaded
- **THEN** the retake screen shows "No face found" and the no-face retake tip, and no request leaves the browser

#### Scenario: A photo taken from too far away

- **WHEN** the only face the check finds in a photo is narrower than the core's minimum face width
- **THEN** the retake screen shows "Face too small" and the tip to come closer

#### Scenario: A good photo

- **WHEN** a well-lit single-face photo is uploaded
- **THEN** the quiz's first question is shown, and no request has gone to the analyze route

#### Scenario: A good retake after the quiz

- **WHEN** a person who has answered every question takes a new photo that passes
- **THEN** the analysis starts with that photo's crop, without showing the quiz again

#### Scenario: The type refuses a pass without its photo

- **WHEN** a checked photo, or the flow's checked event, is written with no problem and no traits or crop, or with a problem and a photo
- **THEN** it does not typecheck

### Requirement: Two measurable faces ask for a retake

When the photo holds two faces that are each at least the core's minimum face width, the check SHALL report `several-faces` and show its retake tip. When the second face is narrower, the photo SHALL be checked as the larger face alone. At most two faces SHALL be reported for a photo, the two widest when its parts were searched.

The threshold is measured on the labeled eval set (`analysis-eval`, 2026-10-09): 1 of 72 usable photos is rejected as `several-faces`, and 10 of 16 photos with a second face of about the subject's size get `several-faces` (1 passes; the rest get another problem first). A narrower width would only reject more, so it stays.

#### Scenario: Two people

- **WHEN** a photo holds two faces, each 200 px wide
- **THEN** the retake screen shows the several-faces tip

#### Scenario: A small face in the background

- **WHEN** a photo holds a 400 px face and a 60 px face
- **THEN** only the 400 px face is checked
