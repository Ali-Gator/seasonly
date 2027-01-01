## MODIFIED Requirements

### Requirement: Every photo is checked on the device before anything is uploaded

A taken or uploaded photo SHALL be checked in the browser: face landmarks, the face count, and the core photo check. Exactly one outcome SHALL follow:

- **Fails:** a retake screen with the heading "Let’s retake this one", the photo as taken, the problem's title and message as a danger note, its retake tip as a note with the tip's icon, and two actions: "Retake photo" and "Upload a different photo".
- **Passes:** the quiz's first question. If every question was already answered in this visit, the analysis starts instead. No step asks the person to agree before the quiz.

A checked photo's type SHALL carry its traits and its face crop exactly when it passes, so a pass can never reach the flow without the photo it uploads.

#### Scenario: A photo with no face

- **WHEN** a photo with no face is uploaded
- **THEN** the retake screen shows "No face found" and the no-face retake tip, and no request has gone to the analyze route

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

### Requirement: Nothing leaves the device before the quiz is finished

The photo, its face crop, the crop's outline and its traits SHALL NOT be sent anywhere before the person answers the quiz's last question. They SHALL be sent only with the analyze request. A person who leaves the flow before that sends none of them, whether by Back, by closing the page or by reloading it. What does leave earlier is analytics, never the photo: the photo check's event, with colors measured from the photo ("Each photo check is reported without photo data"), and the taps on the quiz's answers. The full photo SHALL never be sent.

#### Scenario: Leaving during the quiz

- **WHEN** a person whose photo passed answers two questions and then goes Back to the photo guide
- **THEN** no request has gone to the analyze route

#### Scenario: The quiz is finished

- **WHEN** the person answers the last question
- **THEN** one analyze request carries the answers, the traits and the face crop

#### Scenario: The quiz is finished with an outline

- **WHEN** the person whose photo passed with an outline answers the last question
- **THEN** that one analyze request also carries the outline, and no other request carries it

### Requirement: Answers from the quiz page skip the quiz

`/analyze` SHALL accept the quiz page's four answers in its address as `veins`, `jewelry`, `sun` and `hair` query parameters. When all four are present and each is a value the core accepts for its question (`unsure` included), the flow SHALL keep them as the person's answers and treat the quiz as done: it opens on the photo guide as usual, and once a photo passes the check, or the person continues with the quiz only after two failed checks, the analysis SHALL run with those answers without showing the quiz. When any of the four is missing or not accepted, the flow SHALL ignore all four and run as if none were given. Either way, once the flow has opened, the address SHALL drop the four parameters and keep the path, every other query parameter and the hash, as it does for `start`; a reload then starts at the photo guide with no answers. Next's router SHALL then hold that same address, as it does for `start`, and syncing it SHALL NOT discard a link tap, whether the answers were kept or ignored. No part of the photo and no analyze request SHALL be sent before the photo passes or the quiz-only path is chosen. Analytics may leave earlier, as "Nothing leaves the device before the quiz is finished" says.

#### Scenario: Opening with the quiz page's answers

- **WHEN** `/analyze?veins=green&jewelry=gold&sun=burn-tan&hair=dark&utm_source=tiktok` opens
- **THEN** the photo guide is shown and the address reads `/analyze?utm_source=tiktok`

#### Scenario: A passing photo goes straight to the analysis

- **WHEN** a person who opened `/analyze` with the quiz page's answers takes a photo that passes the check
- **THEN** one analyze request carries those four answers with the traits and the crop, and no quiz question was shown

#### Scenario: The quiz-only path keeps the answers

- **WHEN** a person who opened `/analyze` with the quiz page's answers fails the check twice and chooses "Continue with the quiz only"
- **THEN** one analyze request carries those four answers and no crop, and no quiz question was shown

#### Scenario: An answer the core does not accept

- **WHEN** `/analyze?veins=purple&jewelry=gold&sun=burn-tan&hair=dark` opens and a photo then passes
- **THEN** the address reads `/analyze` and the quiz starts at question 1 with no answer chosen

#### Scenario: Reload after opening with answers

- **WHEN** a person who opened `/analyze` with the quiz page's answers reloads the page and a photo then passes
- **THEN** the quiz starts at question 1 with no answer chosen

#### Scenario: The router sync after ignored answers

- **WHEN** `/analyze?veins=green` opens, so the flow drops the parameter and keeps no answer
- **THEN** the router sync has run by the end of the microtasks of the task that dropped it, before a link tap handled in a later task can start a navigation
