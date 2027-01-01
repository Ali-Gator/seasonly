## MODIFIED Requirements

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
- Sentry, Germany: error reports, and load times from about one page load in ten, with the page address, the browser, the device, the IP address and the approximate location. The address can include a report id or the quiz answers;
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
- **THEN** it names error reports and load times from about one page load in ten, the page address, the browser, the device, the IP address and the approximate location, and says that the address can include a report id or the quiz answers
