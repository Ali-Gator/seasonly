## Context

Why: proposal.md. One investigator read BL-138 and swept the site for false statements of the same kind; the planning agent checked each finding in the code and in Sentry.

| Id                          | Lane | Why                                                                       |
| --------------------------- | ---- | ------------------------------------------------------------------------- |
| BL-138                      | B, C | approved copy, on the canvas, pinned by an existing test                  |
| BL-139                      | B, C | name the traces or stop them is the user's call; the row is on the canvas |
| BL-140                      | B    | wording of a legal page; the sentence is not on the canvas                |
| BL-141                      | B, C | approved copy, on the canvas                                              |
| BL-142                      | B, C | the canvas showed the screen with a photo only                            |
| BL-32, BL-33, BL-51         | D    | 2 of about 20 people; no sign of abuse; 42 of about 50 photo checks       |
| BL-13, BL-39, BL-50, BL-102 | D    | need more labeled people or photos                                        |
| BL-54                       | D    | 1,000 TikTok followers                                                    |

## Members

### BL-138: the note speaks of the photo

In `apps/web/src/app/(site)/how-it-works/page.tsx`, the body of the "Only a crop of your face is uploaded" note takes the copy under "Design". Two things in the old text were false:

- "Nothing is uploaded until…": `flow.tsx` sends `photo_checked` as soon as the check ends, and it carries `skin_lab` and `eye_white_lab`.
- "The background … stay[s] on your phone": `cropBox` (`lib/capture/faces.ts`) widens the face box by 30 % on every side, so the crop holds some background. The outline is a separate file and does not cut the crop.

The same claim in the `capture-flow` spec is corrected by the delta: a person who leaves early sends none of the photo's parts, and a photo with no face sends nothing to the analyze route. The code and the tests already say exactly that, so neither changes. The requirement keeps its title, "Nothing leaves the device before the quiz is finished", because `flow-state.test.ts` cites its anchor.

The review found the same claim twice more in `capture-flow`: in "Answers from the quiz page skip the quiz", corrected by the delta, and in the Purpose, which archive leaves alone, corrected in the permanent spec.

**Correction to the bullet:** "right after the check" holds for photos that fail it too, and the bullet does not name the background.

### BL-139: the Sentry row says what Sentry receives

In `SERVICES`, `apps/web/src/app/(site)/privacy/page.tsx`, the second field of the "Sentry, Germany" row takes the copy under "Design". "30 days." stays: Sentry's retention page gives the Developer plan 30 days for errors and for spans alike (docs.sentry.io, read 2027-01-01).

**What Sentry gets today** (project `seasonly`, read 2027-01-01):

- `tracesSampleRate: 0.1` in `baseSentryOptions` applies to every runtime, so about one in ten page loads and taps is timed with no error.
- Page-load and navigation timings carry the full address with its query, the browser, the system, the device and the city. Tap timings (`ui.interaction.click`) also carry the IP address (`client.address`) and the CSS classes of the element tapped, never which answer it was.
- The address is read before the flow cleans it: production has `/analyze?start=camera`, which `flow.tsx` strips in the same call as the quiz answers. The quiz page's selfie button links to `/analyze?veins=…` through the same client navigation, so the answers can be in it. None was found in the 30 days that Sentry keeps, which at this traffic and sampling proves nothing.
- Server timings keep header names, but the values for the IP address, the city, the cookies and the authorization are stored as `[Filtered]`. Plugin calls show only the chat app's own server. No span holds a tool argument, a prompt or the model's text. So the plugin section of `/privacy` does not change.
- Timings of the requests that store a face crop name the file, which is the report id.
- No production error event is in the 30 days that Sentry keeps, so what an error carries comes from the code: `extra: { reportId }`, and the page address.

### BL-140: no photo, no face crop

In the same file, "If you skip the photo, we store only your report." becomes the copy under "Design". An address (`/api/reports/[id]/email`) and the Premium record are stored for a quiz-only report as for any other.

"Last updated" on `/privacy` becomes the day the change ships, once for BL-139 and BL-140. `/terms` keeps its date.

### BL-141: the quiz page says what the analytics keep

In `FAQ`, `apps/web/src/app/(site)/color-analysis-quiz/page.tsx`, the answer to "Is my result saved?" takes the copy under "Design". `quiz_page_completed` carries the season family, and PostHog's click capture records the answers tapped.

### BL-142: no photo lines without a photo

In `Analyzing`, `apps/web/src/app/(flow)/analyze/_reveal/steps.tsx`, the first two entries of `lines` are left out when `cropUrl` is null. Nothing else on the screen changes: the crop and the button are already hidden then.

## Checked and left alone

- The upload notice under the guide's buttons, "Only a crop of your face is sent, once you finish the quiz": it speaks of the photo, and it is true of the photo.
- "This happens on your phone. Nothing is uploaded yet." on the checking screen: the event goes out only after the check ends.
- `/terms`, "a crop of your face is sent for the analysis": it says more than happens for a photo that fails the check, never less.
- "Deleted within 24 hours": a crop can stay longer in the worst case, which the user accepted on 2026-10-20 (`backlog-16`).

## Design

**MVP canvas version 98** (1798815063-e85b), edited in place by the agent (97 held an earlier Sentry row). The texts:

- **BL-138**, board "17 /how-it-works", the note: The rest of your photo never leaves your phone. No part of the photo is uploaded until it passes the check and you finish the quiz.
- **BL-139**, boards "20 Legal page · /privacy and /terms" at 375 and 1280, the Sentry row: Error reports, and timings of about one in ten page loads and taps, with the page address, your browser, your device, your IP address and your approximate location. They can include a report id or your quiz answers.
- **BL-140**, on no board: If you skip the photo, there is no face crop to store.
- **BL-141**, boards "23 /color-analysis-quiz · question 1" at 375 and 1280, the FAQ: We save no report: your result is worked out in your browser. Our analytics record your answers and your season family anonymously. Add a selfie to get a full report.
- **BL-142**, new board "07b Analyzing · no photo" at 375 (`AnalyzingNoPhoto.dc.html`): board 07 without the crop, the first two lines and the button.

**Approved:** Oleg, 2027-01-01: board 07b as drawn (Decision 6), the other texts through Decisions 1 to 4.

## Decisions

### Decision 1: BL-138, the wording and the test edit

- **Options:** speak of the photo only; also say that the analytics get the measured colors.
- **Trade-off:** the second is more open, but puts an analytics detail in a note about the photo. `/privacy` names the colors and is linked just below.
- **Test edit:** in `content.test.tsx`, "says the crop is uploaded after the check and the quiz, with no agreement step", the assertion on "Nothing is uploaded until the photo passes the check and you finish the quiz." pins the false sentence. It takes the new one.
- **Recommendation:** the photo only.
- **Answer:** the photo only, and the test edit (user, 2027-01-01).

### Decision 2: BL-139, name the traces or turn them off

- **Options:** name them in the row; set the trace rate to 0.
- **Trade-off:** turning them off sends less, but loses the page speed traces and the only source that shows abuse of `/api/mcp` (BL-33). The row would change anyway, since errors carry the browser, the device and the location too.
- **Recommendation:** name them.
- **Answer:** name them (user, 2027-01-01).
- **Corrected later:** the first wording named page loads only. A last check found that taps are timed too, and that the report id is not only in the address. The user approved the corrected row under "Design" (2027-01-01).

### Decision 3: BL-140, the sentence about skipping the photo

- **Options:** say there is no face crop to store; remove the sentence.
- **Recommendation:** say it, since it answers a quiz-only reader directly.
- **Answer:** say there is no face crop to store (user, 2027-01-01).

### Decision 4: BL-141, the answer to "Is my result saved?"

- **Options:** say what the analytics keep; only drop the "No."; leave it and drop the item.
- **Recommendation:** say what the analytics keep.
- **Answer:** say what the analytics keep (user, 2027-01-01).

### Decision 5: BL-142, the screen without a photo

- **Options:** show only the two quiz lines; keep four lines with new words.
- **Trade-off:** four lines keep the height, but two of them would be made up to fill it.
- **Recommendation:** the two quiz lines.
- **Answer:** the two quiz lines (user, 2027-01-01).

### Decision 6: the canvas

- **Options:** the agent edits it in place; the user draws it.
- **Recommendation:** the agent.
- **Answer:** the agent edits it, and board 07b is approved as drawn (user, 2027-01-01).
