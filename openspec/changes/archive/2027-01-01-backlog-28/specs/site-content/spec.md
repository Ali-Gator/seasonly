## MODIFIED Requirements

### Requirement: How it works describes the real checks

`/how-it-works` SHALL list every reason a photo is turned back, each under the title of its retake tip: "Too dark", "Tinted light", "Filter detected", "No face found", "Face too small" and "More than one face". The page SHALL say what happens when the photo and the quiz disagree, using the shared agreement copy: the photo counts for more. It SHALL NOT promise a correct result. The page SHALL link to `/sample-report`, `/privacy` and `/color-analysis-gpt-alternative`.

The FAQ answer to "Why was my photo rejected?" SHALL name each of those reasons, in the words of canvas board HowItWorks: "The photo check found something that would throw off your result: too little light, tinted light, a filter, no face in the frame, a face too small to read, or more than one face. You get one tip to fix it, then retake."

Where the page says when the face crop is uploaded, it SHALL say: after the photo passes the check and the quiz is finished. It SHALL NOT mention an agreement step, since the flow has none.

The note under "Only a crop of your face is uploaded" SHALL speak of the photo only, in the words of canvas v98 board HowItWorks: "The rest of your photo never leaves your phone. No part of the photo is uploaded until it passes the check and you finish the quiz." It SHALL NOT say that nothing is uploaded before then, since the photo check's event carries colors measured from the photo (capture-flow, "Each photo check is reported without photo data"). It SHALL NOT say that the background stays on the phone, since the crop keeps a margin around the face.

The FAQ answer to "What happens to my photo?" SHALL be, in the words of canvas v55 board HowItWorks: "Only a crop of your face is uploaded, after the photo passes the check and you finish the quiz. We delete our copy within 24 hours. Google may keep one up to 90 days for abuse checks. We keep your report, not your photo."

#### Scenario: All five rejections

- **WHEN** `/how-it-works` is rendered
- **THEN** it names "Too dark", "Tinted light", "Filter detected", "No face found" and "More than one face"

#### Scenario: A face too small is a rejection too

- **WHEN** `/how-it-works` is rendered
- **THEN** it also names "Face too small", and the answer to "Why was my photo rejected?" lists "a face too small to read"

#### Scenario: Photo and quiz disagree

- **WHEN** `/how-it-works` is rendered
- **THEN** it says that when photo and quiz point different ways, the photo counts for more

#### Scenario: When the crop is uploaded

- **WHEN** `/how-it-works` is rendered
- **THEN** it says only a face crop is uploaded, after the photo passes the check and the quiz is finished, and it holds no "you agree"

#### Scenario: The FAQ names Google's copy

- **WHEN** `/how-it-works` is rendered
- **THEN** the answer to "What happens to my photo?" says "We delete our copy within 24 hours. Google may keep one up to 90 days for abuse checks." and holds no "It is deleted within 24 hours"

#### Scenario: The upload note speaks of the photo only

- **WHEN** `/how-it-works` is rendered
- **THEN** the note reads "The rest of your photo never leaves your phone. No part of the photo is uploaded until it passes the check and you finish the quiz.", and the page holds neither "Nothing is uploaded until" nor "The background and the rest of the photo"
