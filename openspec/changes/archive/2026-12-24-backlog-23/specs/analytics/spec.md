## MODIFIED Requirements

### Requirement: Share and save events carry how they ended

- `share_tapped` SHALL fire on each tap of "Share my season" or the header's "Share", with `place` (`header` or `actions`) and `outcome`: `shared` when the share sheet completed, `panel` when the share panel opened instead, `cancelled` when the person closed the share sheet.
- `share_card_downloaded` SHALL fire on each tap of a share panel's Download, with `ratio` (`story` or `post`).
- `palette_saved` SHALL fire when "Save my palette" saves the image, with `method` (`share-sheet` or `download`). A cancelled share sheet SHALL send nothing.
- `premium_tapped` SHALL fire once interest is recorded, and SHALL NOT fire for a failed tap.

A tap that is ignored because a share is already open SHALL send nothing.

None of them SHALL carry the report id or the address.

#### Scenario: Sharing from a phone

- **WHEN** a person taps "Share my season" on a phone whose share sheet accepts files and completes the share
- **THEN** one `share_tapped` event is sent with `place` `actions` and `outcome` `shared`

#### Scenario: Sharing from a laptop

- **WHEN** a person taps "Share my season" in a browser that cannot share files, then "Download" under the post card
- **THEN** `share_tapped` is sent with `outcome` `panel`, then `share_card_downloaded` with `ratio` `post`

#### Scenario: Saving by download

- **WHEN** a person taps "Save my palette" in a browser that cannot share files
- **THEN** one `palette_saved` event is sent with `method` `download`

#### Scenario: A failed Premium tap

- **WHEN** the interest route fails
- **THEN** no `premium_tapped` event is sent

#### Scenario: A double tap sends one event

- **WHEN** a person taps "Share my season" twice at once on a phone whose share sheet accepts files, and completes the share
- **THEN** one `share_tapped` event is sent, with `outcome` `shared`
