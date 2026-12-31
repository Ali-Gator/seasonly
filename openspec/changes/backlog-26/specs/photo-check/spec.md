## MODIFIED Requirements

### Requirement: Each problem has its own retake tip

Each of the five problems SHALL have its own retake tip, and so SHALL `several-faces`. The check never reports `several-faces`: the web flow detects it from the face count, and the vision call can report it too. A tip has a title, a message saying what is wrong, a tip saying how to retake, and an icon name. All six SHALL be distinct. Each of the five SHALL equal the copy of its screen on the approved MVP canvas (`BadNoFace`, `BadSmallFace`, `BadDark`, `BadTint`, `BadFilter`). The several-faces tip SHALL equal the copy approved for it on the canvas. The small-face tip SHALL also help when the photo itself is too small, since a face that already fills half of a tiny copy cannot come closer.

#### Scenario: Four bad photos, four tips

- **WHEN** a no-face, a dark, a tinted and a filtered photo are each checked
- **THEN** each reports its own problem, and the four retake tips are distinct

#### Scenario: Tips match the canvas

- **WHEN** the retake tips are read
- **THEN** each title, message, tip and icon equals the copy on its canvas screen

#### Scenario: Several faces has its own tip

- **WHEN** the several-faces tip is read
- **THEN** it differs from the other five and equals its approved canvas copy

#### Scenario: The small-face tip says to come closer

- **WHEN** the small-face tip is read
- **THEN** its title is "Face too small" and its tip starts with "Come closer"

#### Scenario: A close-up in a tiny photo

- **WHEN** a 200 px wide photo whose face fills half its width is checked
- **THEN** `small-face` is reported, and its tip also says to upload the original photo
