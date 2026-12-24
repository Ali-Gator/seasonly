## MODIFIED Requirements

### Requirement: Each season has a palette image

For each of the 12 season slugs, `/images/palette/<slug>` SHALL answer a 1080 × 1920 PNG. It SHALL be generated at build time, so a request never renders. Any other slug SHALL answer 404.

The PNG SHALL be at most 130,000 bytes. Making it smaller SHALL keep every chip's exact color.

#### Scenario: Soft Autumn's palette image

- **WHEN** `/images/palette/soft-autumn` is requested
- **THEN** it answers 200 with `image/png`, and the image is 1080 pixels wide and 1920 high

#### Scenario: Every season

- **WHEN** the palette image of each of the 12 slugs is rendered
- **THEN** each is a 1080 × 1920 PNG

#### Scenario: An unknown season

- **WHEN** `/images/palette/autumn` is requested
- **THEN** it answers 404

#### Scenario: A light image with exact colors

- **WHEN** the palette image of each of the 12 slugs is rendered
- **THEN** each is at most 130,000 bytes, and each of the season's 30 colors fills its chip with exactly its hex
