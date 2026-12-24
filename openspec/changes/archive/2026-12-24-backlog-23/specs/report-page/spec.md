## MODIFIED Requirements

### Requirement: Share my season hands over the share cards

"Share my season" SHALL hand the season's 9:16 card (`/images/share/<slug>/story`) to the phone's share sheet, with the text "My color season: <Season>. Find yours at seasonly.me", where the browser can share files. Elsewhere it SHALL open a closable panel titled "Share my season", saying "Download a card, then post it from your photos.", that shows both cards (story and post) with their alt text, each with a "Download" button. Cancelling the share sheet SHALL change nothing.

While a share is open, a further tap on the same button within 2 seconds SHALL do nothing: it SHALL NOT open the panel behind the sheet. After that a tap SHALL work as a first tap does, even when the browser never reports how the share ended.

#### Scenario: A phone that shares files

- **WHEN** a person on a browser that can share PNG files chooses "Share my season" on a Soft Autumn report
- **THEN** the share sheet opens with the Soft Autumn story card

#### Scenario: A desktop browser

- **WHEN** the browser cannot share files
- **THEN** both cards are shown with their alt text and a download each

#### Scenario: A double tap on Share my season

- **WHEN** a person taps "Share my season" twice at once in a browser that can share files
- **THEN** the share sheet opens once, and the panel does not open

### Requirement: Save my palette saves the palette image

"Save my palette" SHALL hand the season's palette image (`/images/palette/<slug>`) to the share sheet where the browser can share files, and otherwise download it as `seasonly-<slug>-palette.png`. Once handed over, the button SHALL read "Saved" with a check icon and be disabled. A cancelled share sheet or a failed download SHALL leave the button as it was.

While a share is open, a further tap within 2 seconds SHALL do nothing: it SHALL NOT download the image or show "Saved". After that a tap SHALL work as a first tap does, even when the browser never reports how the share ended.

#### Scenario: Saved

- **WHEN** the download of the Soft Autumn palette image starts
- **THEN** the file is `seasonly-soft-autumn-palette.png` and the button reads "Saved", disabled

#### Scenario: Cancelled

- **WHEN** the person closes the share sheet without choosing
- **THEN** the button still reads "Save my palette"

#### Scenario: A double tap, then a closed sheet

- **WHEN** a person taps "Save my palette" twice at once in a browser that can share files, then closes the share sheet
- **THEN** the share sheet opened once, nothing is downloaded, and the button still reads "Save my palette"

#### Scenario: A save that never reports back

- **WHEN** a share opened by "Save my palette" never settles, and the person taps the button again more than 2 seconds after the share began
- **THEN** the image is handed to the share sheet again
