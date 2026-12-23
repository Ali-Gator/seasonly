## ADDED Requirements

### Requirement: A palette saved from a season page has its own event

`season_palette_saved` SHALL fire when "Save the palette image" on a season page saves the image, with `method`: `share-sheet` when the share sheet took it, `download` when it was downloaded. A tap SHALL send at most one, and a closed share sheet SHALL send nothing. It SHALL carry no other property of its own.

It is not a funnel step: a season page SHALL NOT send `palette_saved`, which stays the report's.

#### Scenario: Saved through the share sheet

- **WHEN** a person taps "Save the palette image" on a season page and the share sheet takes the image
- **THEN** one `season_palette_saved` event is sent with `method` `share-sheet`, and no `palette_saved`

#### Scenario: Saved by download

- **WHEN** a person taps the link in a browser that cannot share files, or before the image is ready
- **THEN** one `season_palette_saved` event is sent with `method` `download`

#### Scenario: The share sheet is closed

- **WHEN** a person taps the link and closes the share sheet
- **THEN** no `season_palette_saved` event is sent
