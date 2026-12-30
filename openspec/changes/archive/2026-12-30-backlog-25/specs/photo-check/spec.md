## RENAMED Requirements

- FROM: `### Requirement: The check reports at most one of four problems`
- TO: `### Requirement: The check reports at most one problem`
- FROM: `### Requirement: A missing, small or cut-off face is reported as no face`
- TO: `### Requirement: A missing, cut-off or small face is turned back`

## MODIFIED Requirements

### Requirement: The check reports at most one problem

The photo check SHALL take the same RGBA pixel buffer, width and height as color sampling, plus the landmarks of one face, or none when no face was detected. It SHALL return either no problem or exactly one of `no-face`, `small-face`, `dark`, `tint` and `filter`. The five SHALL be checked in that order, and the first that applies SHALL be the one reported. Every result SHALL also carry the measurements it was judged by: the face width in pixels, the eye-white color and the skin color, each absent when it could not be measured.

#### Scenario: A good photo

- **WHEN** a synthetic face with natural skin, neutral eye whites and no color cast is checked
- **THEN** no problem is reported, and the face width, eye-white color and skin color are all present

#### Scenario: A photo with two problems

- **WHEN** a photo is both too dark and tinted
- **THEN** only `dark` is reported

### Requirement: A missing, cut-off or small face is turned back

The check SHALL report `no-face` when no landmarks are given or when any landmark falls outside the image. It SHALL report `small-face` when the whole face is inside the image and narrower than the minimum face width. A face that is both cut off and too small SHALL be reported as `no-face`, since coming closer would cut off more of it.

#### Scenario: No face detected

- **WHEN** the check runs with no landmarks
- **THEN** `no-face` is reported and the face width is absent

#### Scenario: A face too small

- **WHEN** the face is narrower than the minimum face width
- **THEN** `small-face` is reported, with the face width

#### Scenario: A face partly out of frame

- **WHEN** some landmarks fall outside the image
- **THEN** `no-face` is reported

#### Scenario: A small face partly out of frame

- **WHEN** a face is narrower than the minimum face width and some of its landmarks fall outside the image
- **THEN** `no-face` is reported

### Requirement: Each problem has its own retake tip

Each of the five problems SHALL have its own retake tip, and so SHALL `several-faces`. The check never reports `several-faces`: the web flow detects it from the face count, and the vision call can report it too. A tip has a title, a message saying what is wrong, a tip saying how to retake, and an icon name. All six SHALL be distinct. Each of the five SHALL equal the copy of its screen on the approved MVP canvas (`BadNoFace`, `BadSmallFace`, `BadDark`, `BadTint`, `BadFilter`). The several-faces tip SHALL equal the copy approved for it on the canvas.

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
