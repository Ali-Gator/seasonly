## 1. Spec deltas

- [x] 1.1 `site-content`, `legal-pages`, `quiz-page`, `season-reveal` and `capture-flow` deltas — written in triage. The `capture-flow` one needs no code and no test: it makes the spec say what the code does

## 2. Fixes — one subagent at a time, serially

Every text is in design.md, "Design", and is copied word for word.

- [ ] 2.1 BL-138 — in `apps/web/src/lib/site-content/content.test.tsx`, the assertion on "Nothing is uploaded until the photo passes the check and you finish the quiz." in "says the crop is uploaded after the check and the quiz, with no agreement step" takes the new note (existing-test edit, approved: design.md Decision 1). Beside it, a new test that the page holds the new note, no "Nothing is uploaded until" and no "The background and the rest of the photo" ({@link openspec/specs/site-content/spec.md#scenario-the-upload-note-speaks-of-the-photo-only}). Both fail first. No other existing assertion is edited
- [ ] 2.2 BL-138 — the note in `apps/web/src/app/(site)/how-it-works/page.tsx`, until 2.1 passes
- [ ] 2.3 BL-139 — a new test in `apps/web/src/app/(site)/legal-pages.test.tsx` that finds the Sentry row as the PostHog test finds its own, and expects it to name error reports, load times from about one page load in ten, the page address, the browser, the device, the IP address, the approximate location, and that the address can include a report id or the quiz answers ({@link openspec/specs/legal-pages/spec.md#scenario-what-sentry-receives}). It fails first. The existing cases are not edited
- [ ] 2.4 BL-139 — the Sentry row in `apps/web/src/app/(site)/privacy/page.tsx`, until 2.3 passes
- [ ] 2.5 BL-140 — a new test in `legal-pages.test.tsx` that `/privacy` says "If you skip the photo, there is no face crop to store." and not "we store only your report" ({@link openspec/specs/legal-pages/spec.md#scenario-skipping-the-photo}). It fails first
- [ ] 2.6 BL-140 — the sentence in `apps/web/src/app/(site)/privacy/page.tsx`, until 2.5 passes. "Last updated" on `/privacy` becomes the ship date, `/terms` keeps its own
- [ ] 2.7 BL-139, BL-140 — the permanent `legal-pages` spec's Behavior text, which archive leaves alone: after the `backlog-27` sentence, one sentence that the user approved the Sentry row and the sentence about skipping the photo on 2027-01-01 (`backlog-28`), with the date `/privacy` now shows. Verify the date matches the page
- [ ] 2.8 BL-141 — a new test in `apps/web/src/app/(site)/color-analysis-quiz/page.test.tsx` that the answer to "Is my result saved?" is the new text and the old "No. Your result is worked out" is gone ({@link openspec/specs/quiz-page/spec.md#scenario-the-saved-result-answer-names-the-analytics}). It fails first
- [ ] 2.9 BL-141 — the answer in `apps/web/src/app/(site)/color-analysis-quiz/page.tsx`, until 2.8 passes
- [ ] 2.10 BL-142 — two new tests in `apps/web/src/app/(flow)/analyze/_reveal/reveal.test.tsx` that render `Analyzing`: with a crop URL it shows the crop and all four lines ({@link openspec/specs/season-reveal/spec.md#scenario-analyzing-with-a-photo}), which passes already; with `null` it shows only "Weighing your quiz answers" and "Matching you to a season", no image and no "photo" ({@link openspec/specs/season-reveal/spec.md#scenario-analyzing-without-a-photo}), which fails first
- [ ] 2.11 BL-142 — `Analyzing` in `apps/web/src/app/(flow)/analyze/_reveal/steps.tsx` leaves out the two photo lines when `cropUrl` is null, until 2.10 passes

## 3. Verify, delete, review, archive, ship

- [ ] 3.1 `pnpm fix`, `pnpm test`, `pnpm test:eval`. No input of the eval changes, so `results.json` must not be stale; if it is, find out why before `pnpm eval:run`
- [ ] 3.2 In the local app at 375: the note on `/how-it-works`, the Sentry row on `/privacy` and the FAQ on `/color-analysis-quiz` read as on canvas version 97, the last two at 1280 too. The analyzing step without a photo matches board 07b
- [ ] 3.3 Delete the bullets BL-138, BL-139, BL-140, BL-141 and BL-142 from `docs/backlog.md`
- [ ] 3.4 `/code-review high` in a fresh subagent; fix, log the rest as new BL items
- [ ] 3.5 Archive (`/opsx:archive` flow, no Tracker), preflight, push, PR, auto-merge with a merge commit
