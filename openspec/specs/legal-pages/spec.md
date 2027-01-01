# legal-pages Specification

## Purpose

The privacy policy at `/privacy` and the terms of use at `/terms`. They tell a person what Seasonly does with their face crop and their data, who else receives it, how long each is kept and how to have it deleted, and on what terms the service is offered.

## Public Interface

| Route      | File                                       | Rendering | Indexed |
| ---------- | ------------------------------------------ | --------- | ------- |
| `/privacy` | `apps/web/src/app/(site)/privacy/page.tsx` | static    | yes     |
| `/terms`   | `apps/web/src/app/(site)/terms/page.tsx`   | static    | yes     |

Both use `pageMetadata` from `lib/site/routes.ts` (`ready: true`) and the layout of canvas board "20 Legal page": overline "Legal", h1, "Last updated" caption, lead, then an h2 per section, at most 720 px wide. The privacy policy's services are a `<dl>`, one row per service with what it gets and "Kept: …".

## Behavior

The text was drafted from the migrations, the vision call (`lib/report-text/index.ts`), `lib/capture/mediapipe.ts`, a recorded network capture of a photo analysis, the email step and a report page on a preview (2026-10-10), and each service's own retention docs, and approved by the user on 2026-10-10 (draft: https://claude.ai/artifact/Hio6CA23jzRxKPr9q83uLH). The operator is "an individual in Bulgaria"; the governing law is Bulgaria's; the contact is `care@seasonly.me`; the minimum age is 16. The legal check was the user's own review (no outside reviewer, recorded 2026-10-10). On 2026-10-12 (`t11-no-consent-step`) the user approved the new basis for the face crop on `/privacy` (the analysis asked for, not a consent screen) and the face-crop sentence in `/terms`; both pages' "Last updated" became October 12, 2026. On 2026-10-30 (`backlog-17`) the user approved naming himself on both pages, the operator being "an individual in Bulgaria, Oleg Gordienov", after OpenAI could not confirm who owns the brand; both dates became October 30, 2026. On 2027-01-01 (`backlog-27`) the user approved the PostHog row that names what PostHog receives; only `/privacy`'s date moved, to January 1, 2027. On 2027-01-01 (`backlog-28`) the user approved the Sentry row that names its timings and what they carry, and the sentence about skipping the photo; `/privacy`'s date stayed January 1, 2027.

Retention stated per service: Vercel request logs 1 hour (Hobby); AI Gateway keeps nothing, Google up to 90 days for abuse checks (Vertex's documented maximum; the Gemini API says "a limited period"); Resend 30 days; PostHog up to 7 years; Sentry 30 days (free plan); jsDelivr aggregated within hours; Google Cloud Storage and the MediaPipe usage log under Google's privacy policy.

## Edge Cases

- MediaPipe sends Google a usage log (`odml.pa.googleapis.com/v1/log`: task type and timings, no image) from every page that runs face detection; version 1.0.1 has no switch to turn it off, so the page names it.
- Resend click and open tracking stay on (the user's choice, 2026-10-10): report links pass through `l.seasonly.me`, and the Resend row says so.
- `vercel.live` appears only on previews (the feedback toolbar) and is not listed.
- A change of plan, provider or retention (Vercel Pro and ZDR, a Sentry Team plan, Resend tracking off) changes the page: update the text and its "Last updated" date.

## Requirements

### Requirement: The privacy policy names what is stored and for how long

`/privacy` SHALL name each item Seasonly stores, with its purpose and how long it is kept:

- the face crop: kept for up to 24 hours after the analysis, for the report text and the draping preview;
- the report record: the season, the measured color traits, the quiz answers and the personal text; kept until the person asks for deletion;
- email addresses: up to 3 per report. Each is used to send the report and, for a report whose Premium button was tapped, one email when Premium launches. Kept until the person asks for deletion;
- the Premium interest record: kept until the person asks for deletion.

It SHALL say that the report link is the only key to a report. Anyone holding the link can open the report, can fetch the face crop while it is kept, and can read the address shown after Premium is tapped.

It SHALL say that without a photo there is no face crop to store. It SHALL NOT say that only the report is stored then, since an email address and the Premium record are stored for any report.

It SHALL say that the full photo never leaves the device. It SHALL say that face landmarks are found on the device and are never used to identify anyone. It SHALL say that neither Seasonly nor the AI provider uses the crop to train models.

#### Scenario: Reading the stored items

- **WHEN** a person reads `/privacy`
- **THEN** it names the face crop with "24 hours", the report record, the email addresses and the interest record, each with its purpose and how long it is kept

#### Scenario: The report link

- **WHEN** a person reads `/privacy`
- **THEN** it says that anyone holding the report link can open the report, fetch the crop while it is kept and see the address after Premium is tapped

#### Scenario: Skipping the photo

- **WHEN** a person reads what is stored on `/privacy`
- **THEN** it says "If you skip the photo, there is no face crop to store.", and it does not say that only the report is stored

### Requirement: The privacy policy names every service that receives data

`/privacy` SHALL name every outside service that receives data from a visit, and what it receives:

- Vercel: hosting, the BotID check on the analyze and email routes, Speed Insights;
- Supabase: the database and file storage, in the EU;
- Google, through Vercel AI Gateway: the face crop, the season, the measured traits and the quiz answers, for the report text (a quiz-only analysis sends nothing). Google does not train on them, but may keep them for a limited time to monitor abuse;
- Resend: the address and the report email;
- PostHog, EU: anonymous steps through the site, including the quiz answers, the photo check's outcome, the skin and eye-white colors measured from the photo, and the season; also the site or link the person came from, the browser, the device and the approximate location, worked out from the IP address. Report ids are masked, and it gets no email address. It sets a first-party cookie;
- Sentry, Germany: error reports, and timings of about one in ten page loads and taps, with the page address, the browser, the device, the IP address and the approximate location. They can include a report id or the quiz answers;
- jsDelivr and Google Cloud Storage: the browser downloads the face-detection code and model from them, so they see the visitor's IP address.
- Google, through the face-detection code: MediaPipe sends Google a usage log from the browser (which task ran and how long it took, never the photo), so Google sees the visitor's IP address. MediaPipe offers no switch to turn it off.

For each service, the page SHALL also say how long that service keeps what it receives, as the service's own documentation or account settings state it. A deletion request reaches Seasonly's own records, not these copies, and the page SHALL say so.

A service that receives data and is missing from the list is a defect in the page.

**Unenforced:** completeness is checked by recording the network requests of a full photo analysis, the email step and the report page on a deployment, and comparing their hosts with the list. The check is recorded in the change's tasks.

#### Scenario: The AI provider

- **WHEN** a person reads `/privacy`
- **THEN** it names Google and Vercel AI Gateway, says they get the face crop, says Google does not train on it, and says Google may keep it for a limited time to monitor abuse

#### Scenario: Every service

- **WHEN** a person reads `/privacy`
- **THEN** it names Vercel, Supabase, Google, Resend, PostHog, Sentry and jsDelivr, each with what it receives and how long it keeps it

#### Scenario: What PostHog receives

- **WHEN** a person reads the PostHog row of `/privacy`
- **THEN** it names the quiz answers, the photo check's outcome, the skin and eye-white colors measured from the photo, the season, the site or link the person came from, the browser, the device and the approximate location worked out from the IP address, and says that report ids are hidden and no email address is sent

#### Scenario: What Sentry receives

- **WHEN** a person reads the Sentry row of `/privacy`
- **THEN** it names error reports and timings of about one in ten page loads and taps, the page address, the browser, the device, the IP address and the approximate location, and says that they can include a report id or the quiz answers

### Requirement: The privacy policy says who runs Seasonly and how to use one's rights

`/privacy` SHALL give the operator's name and country and a contact email address. It SHALL say that a person can ask for a copy of their data, for its correction or for its deletion. It SHALL say that a request is answered within 30 days. It SHALL say what to send: the report link, or the email address. It SHALL say the person may complain to their data protection authority. It SHALL show the date it was last updated.

It SHALL state the basis for using the face crop and the rest of the data: they are needed to give the person the analysis and the report they asked for. It SHALL NOT name a consent screen as that basis, since the flow has none. The wording of the basis SHALL be approved by the user before it ships.

#### Scenario: Asking for deletion

- **WHEN** a person reads `/privacy`
- **THEN** it gives the contact address, says to send the report link or the email address, and says the request is answered within 30 days

#### Scenario: The basis for using the crop

- **WHEN** a person reads `/privacy`
- **THEN** it says the face crop is used because it is needed for the analysis the person asked for, and it does not mention a consent screen

#### Scenario: The privacy policy names the operator

- **WHEN** a person reads `/privacy`
- **THEN** it says Seasonly is run by an individual in Bulgaria, Oleg Gordienov

### Requirement: The terms state what the service is and its limits

`/terms` SHALL say:

- that a result is an estimate for choosing colors, not professional, medical or other advice;
- the minimum age for using the service;
- that a person may upload only a photo of themselves;
- that taking or uploading a photo sends a crop of the face for the analysis, as the privacy policy describes;
- that the service is provided as is, with no warranty, and the limits of liability;
- that the terms may change, and how changes are announced;
- the governing law, the operator's name and the operator's contact address.

It SHALL link to `/privacy` and show the date it was last updated.

The section with the contact address SHALL carry the id `contact`, so `https://seasonly.me/terms#contact` is the support URL the chat-plugin listings give. Since the listings' public URLs must identify the plugin's publisher, that section SHALL name the operator.

#### Scenario: Reading the terms

- **WHEN** a person reads `/terms`
- **THEN** it states the result is an estimate, the minimum age, own photos only, that a photo sends a face crop for the analysis, no warranty, the governing law and the contact address, and links to `/privacy`

#### Scenario: The support link

- **WHEN** `/terms` is rendered
- **THEN** a `section` with `id="contact"` holds the "Law and contact" heading and the `mailto:care@seasonly.me` link

#### Scenario: The terms name the operator

- **WHEN** `/terms` is rendered
- **THEN** the `section` with `id="contact"` says Seasonly is run by an individual in Bulgaria, Oleg Gordienov

### Requirement: The legal pages are live and indexed

`/privacy` and `/terms` SHALL be marked ready. Each SHALL be served without `noindex` and SHALL appear in the sitemap. The text "Coming soon" SHALL appear on neither page.

#### Scenario: The privacy page is fetched

- **WHEN** `/privacy` is fetched
- **THEN** it carries no `noindex`, holds no "Coming soon", and `https://seasonly.me/privacy` is in the sitemap

#### Scenario: The terms page is fetched

- **WHEN** `/terms` is fetched
- **THEN** it carries no `noindex`, holds no "Coming soon", and `https://seasonly.me/terms` is in the sitemap

### Requirement: The privacy policy covers the chat plugin

`/privacy` SHALL have a section on the Seasonly plugin for ChatGPT and Claude. The section SHALL say that:

- the plugin receives only the four quiz answers the chat passes to it, and no photo, message text, name or account;
- the plugin stores nothing and sends no analytics event;
- Vercel's request logs and Sentry's error reports apply, as for the site;
- the chat provider (OpenAI for ChatGPT, Anthropic for Claude) handles the conversation under its own privacy policy, which the section links.

The section's text SHALL be approved by the user before it ships, and the page's "Last updated" date SHALL change with it.

#### Scenario: Reading the privacy plugin section

- **WHEN** a person reads `/privacy`
- **THEN** it says the plugin receives only the four quiz answers, stores nothing, and that OpenAI or Anthropic handles the conversation under its own policy, with links to both

### Requirement: The terms say which age rule covers the chat plugin

`/terms` SHALL say which minimum age applies to the Seasonly plugin in ChatGPT and Claude. OpenAI accepts only plugins that suit users aged 13 to 17. The plugin takes no photo, no personal detail and stores nothing, so the proposed rule is: the site's minimum age (16) applies to the photo analysis and the report, and the plugin follows the age rules of the chat app it runs in. The rule and its wording SHALL be approved by the user before they ship. The terms' "Last updated" date SHALL change with them.

#### Scenario: Reading the terms' plugin age rule

- **WHEN** a person reads `/terms`
- **THEN** it says which minimum age applies to the chat plugin, apart from the site's photo analysis and report
