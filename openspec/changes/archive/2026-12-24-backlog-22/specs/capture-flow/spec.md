## MODIFIED Requirements

### Requirement: Answers from the quiz page skip the quiz

`/analyze` SHALL accept the quiz page's four answers in its address as `veins`, `jewelry`, `sun` and `hair` query parameters. When all four are present and each is a value the core accepts for its question (`unsure` included), the flow SHALL keep them as the person's answers and treat the quiz as done: it opens on the photo guide as usual, and once a photo passes the check, or the person continues with the quiz only after two failed checks, the analysis SHALL run with those answers without showing the quiz. When any of the four is missing or not accepted, the flow SHALL ignore all four and run as if none were given. Either way, once the flow has opened, the address SHALL drop the four parameters and keep the path, every other query parameter and the hash, as it does for `start`; a reload then starts at the photo guide with no answers. Next's router SHALL then hold that same address, as it does for `start`, and syncing it SHALL NOT discard a link tap, whether the answers were kept or ignored. Nothing SHALL be sent before the photo passes or the quiz-only path is chosen, as "Nothing leaves the device before the quiz is finished" requires.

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
