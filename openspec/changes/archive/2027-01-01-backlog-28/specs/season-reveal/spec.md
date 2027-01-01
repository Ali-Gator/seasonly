## MODIFIED Requirements

### Requirement: The analyzing step follows the canvas and fails visibly

While the request runs, the flow SHALL show the analyzing screen of canvas artboard 07, or of artboard 07b when the request carries no photo, with these parts:

- the face crop, or no image on the quiz-only path;
- "Reading your colors";
- a progress bar;
- the step lines. With a photo, four: "Checked the light in your photo", "Found your skin, eye and hair colors", "Weighing your quiz answers" and "Matching you to a season". Without a photo, only the last two, since no photo is read.

When the request fails, the flow SHALL show the error screen of canvas artboard 08d, which offers to try again. A failure is a network error, a non-success answer other than 403, or no answer within 45 s. Trying again SHALL re-send the same request.

When the analyze route answers 403, the browser was refused by the bot check, and sending again cannot succeed. The flow SHALL show the blocked screen of canvas artboard 08g instead: the heading "We couldn’t check this browser", the line "Some in-app browsers block our check. Open seasonly.me in Safari or Chrome to continue.", and an action "Copy the link" that copies `https://seasonly.me/analyze` and then reads "Link copied". It SHALL NOT offer "Try again".

#### Scenario: Analyzing with a photo

- **WHEN** the analyzing screen is shown for a request with a photo
- **THEN** it shows the face crop and the four step lines, the two about the photo done

#### Scenario: Analyzing without a photo

- **WHEN** the analyzing screen is shown for a quiz-only request
- **THEN** its only step lines are "Weighing your quiz answers" and "Matching you to a season", and it shows no image and nothing about a photo

#### Scenario: The route fails

- **WHEN** the analyze route answers 500
- **THEN** the error screen is shown, and choosing to try again sends the same request

#### Scenario: The route refuses the request

- **WHEN** the analyze route answers 403
- **THEN** the blocked screen reads "We couldn’t check this browser", offers "Copy the link", and offers no "Try again"

#### Scenario: Copying the link

- **WHEN** the person chooses "Copy the link" on the blocked screen
- **THEN** `https://seasonly.me/analyze` is on the clipboard and the action reads "Link copied"
