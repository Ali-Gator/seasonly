## MODIFIED Requirements

### Requirement: The privacy policy names every service that receives data

`/privacy` SHALL name every outside service that receives data from a visit, and what it receives:

- Vercel: hosting, the BotID check on the analyze and email routes, Speed Insights;
- Supabase: the database and file storage, in the EU;
- Google, through Vercel AI Gateway: the face crop, the season, the measured traits and the quiz answers, for the report text (a quiz-only analysis sends nothing). Google does not train on them, but may keep them for a limited time to monitor abuse;
- Resend: the address and the report email;
- PostHog, EU: anonymous steps through the site, including the quiz answers, the photo check's outcome, the skin and eye-white colors measured from the photo, and the season; also the site or link the person came from, the browser, the device and the approximate location, worked out from the IP address. Report ids are masked, and it gets no email address. It sets a first-party cookie;
- Sentry, Germany: error reports, which can include a report id;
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
