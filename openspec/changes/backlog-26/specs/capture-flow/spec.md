## MODIFIED Requirements

### Requirement: A face found in parts is a face of the whole photo

A face found in parts SHALL be treated as one found at first look: placed at its position in the whole photo, checked, counted and cropped the same way. One face found in two parts SHALL count once. Two readings SHALL be taken for one face only when their boxes share more than half of the area they cover together. A face cut by the edge of a part, and not by the edge of the photo, SHALL be left out, since a neighboring part holds it whole.

#### Scenario: One face in two parts

- **WHEN** two overlapping parts both hold the same face
- **THEN** the face count is 1

#### Scenario: Two people found only in parts

- **WHEN** the first look finds nothing, and the parts hold two different faces, each 130 px wide
- **THEN** the check reports `several-faces`

#### Scenario: Two people whose faces partly overlap

- **WHEN** the first look finds nothing, and the parts hold two faces, each 130 px wide, one 60 px to the side of the other
- **THEN** the check reports `several-faces`

#### Scenario: A face cut by the edge of a part

- **WHEN** a part's edge inside the photo cuts a face, and a neighboring part holds it whole
- **THEN** only the whole one is used

#### Scenario: A face cut by the edge of the photo

- **WHEN** a face found in a part runs past the edge of the photo
- **THEN** it is kept, and the check reports `no-face`
