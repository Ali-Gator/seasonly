## MODIFIED Requirements

### Requirement: A season page offers its palette image to save

Beside the palette image, each season page SHALL show a link "Save the palette image" that downloads that season's palette image as `seasonly-<slug>-palette.png`, the file name a report's "Save my palette" uses.

In a browser that can share files, a tap on the link SHALL hand the image to the share sheet instead, so a phone can save it to its photos. When the image is not ready at the tap, or the browser refuses to share it, the link SHALL download it. A fetch that failed SHALL be tried again at the tap, so a later tap can share. A closed share sheet SHALL leave the page as it was and download nothing. The link SHALL look and read the same in every case, and SHALL be in the server-rendered page and download the image without JavaScript.

While a share is open, a further tap within 2 seconds of the tap that opened it SHALL do nothing, so a double tap saves once. After those 2 seconds a tap SHALL work as a first tap does, even when the browser never reports how the share ended. A share that ends late SHALL NOT release a newer one early.

The page SHALL NOT fetch the image for sharing before the link comes near the viewport, so a visit that never scrolls there does not fetch it for sharing.

#### Scenario: The save link

- **WHEN** `/seasons/true-summer` is rendered
- **THEN** it holds a link "Save the palette image" to `/images/palette/true-summer` that downloads as `seasonly-true-summer-palette.png`

#### Scenario: Every season's save link

- **WHEN** any of the 12 season pages is rendered
- **THEN** its save link points at that season's own palette image

#### Scenario: Saving from a phone

- **WHEN** a person taps "Save the palette image" on `/seasons/true-summer` in a browser that can share files, with the image ready
- **THEN** the share sheet opens with the file `seasonly-true-summer-palette.png`, and no download starts

#### Scenario: Saving where files cannot be shared

- **WHEN** a person taps the link in a browser that cannot share files
- **THEN** the image downloads as `seasonly-<slug>-palette.png`

#### Scenario: Tapping before the image is ready

- **WHEN** a person taps the link before the image has been fetched, or after its fetch failed
- **THEN** the link's own download runs

#### Scenario: A tap after a failed fetch

- **WHEN** the image's fetch failed, and the person taps the link twice in a browser that can share files, with the connection back
- **THEN** the first tap downloads the image and fetches it again, and the second opens the share sheet

#### Scenario: Closing the share sheet

- **WHEN** the share sheet opens from the link and the person closes it
- **THEN** nothing is downloaded

#### Scenario: A visit that never reaches the link

- **WHEN** a season page is open and its save link has not come near the viewport
- **THEN** the link has not fetched the palette image

#### Scenario: A double tap on the save link

- **WHEN** a person taps the link twice at once in a browser that can share files, with the image ready
- **THEN** the share sheet opens once and nothing is downloaded

#### Scenario: A share that never reports back

- **WHEN** a share opened from the link never settles, and the person taps the link again more than 2 seconds after the first tap
- **THEN** the image is handed to the share sheet again
