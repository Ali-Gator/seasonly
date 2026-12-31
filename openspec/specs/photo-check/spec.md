# photo-check Specification

## Purpose

Decides, inside the analysis core, whether a selfie is usable for color analysis before it is sampled. It names the one problem to fix (no face, a face too small, too dark, tinted light, or a filter) and gives the retake tip for it, so a bad photo gets a retake instead of a wrong season.

## Public Interface

```typescript
// packages/analysis/src/photo-check/, re-exported from @seasonly/analysis
export type PhotoProblem = "no-face" | "small-face" | "dark" | "tint" | "filter";
export interface PhotoMeasures {
  faceWidth: number | null; // pixels, landmark bounding box
  eyeWhite: Lab | null; // null when unmeasurable
  skin: Lab | null; // as color sampling measures it
}
export type PhotoCheck =
  | { problem: null; measures: PhotoMeasures; traits: Traits } // a pass carries its traits
  | { problem: PhotoProblem; measures: PhotoMeasures; traits?: never }; // a rejection carries none
export type PhotoCheckInput = Omit<PhotoInput, "landmarks"> & {
  landmarks: PhotoInput["landmarks"] | null; // null = no face detected
};
export function checkPhoto(input: PhotoCheckInput): PhotoCheck;
export const MIN_FACE_WIDTH = 120;
export const EYE_OPENINGS: { right; left }; // landmark index rings, re-exported from sampling
export interface RetakeTip {
  title: string;
  message: string; // what is wrong
  tip: string; // how to retake
  icon: "info" | "sun" | "camera";
}
export const RETAKE_TIPS: Record<RetakeReason, RetakeTip>; // RetakeReason: PhotoProblem | "several-faces"
```

## Behavior

The check runs before sampling, on the same input. In order:

1. No landmarks: the refusals that need none (width, height, buffer and hair-mask length, with sampling's messages), then `no-face` with every measurement null.
2. `samplePhoto` validates the input and gives the skin color and the traits a pass returns.
3. `no-face` when a landmark is outside the image or not a number; then `small-face` when the landmark bounding box is narrower than `MIN_FACE_WIDTH`; then `no-face` when sampling gives no traits, which no face this wide does.
4. The eye white, as sampling reports it (`Sample.eyeWhite`): the pixels inside both eye openings (MediaPipe's `FACEMESH_RIGHT_EYE` and `FACEMESH_LEFT_EYE`, cited in `sampling/regions.ts`), with 478 landmarks the pixels inside each iris circle left out (center landmark 468 / 473, radius the mean distance to its four ring landmarks), the brightest 30% of the rest by L*, then sampling's robust center. Fewer than `MIN_REGION_PIXELS` opening pixels left after the irises leaves it null and skips the next two checks. `dark` when its L* is below 24, then `tint` when its C*ab is above 22.
5. `filter` when skin C*ab is below 2 or above 45, or, from C*ab 6 up, its hue is outside −10° to 100°.

The first problem found is returned with the measurements gathered so far. The eye-white L* and C*ab limits and the hue floor are measured on the labeled eval set (`analysis-eval`, 2026-10-09): the fewest false rejects that keep agreement, label accuracy and the variant catch rate at the untuned level or better, a false-reject rate of 0.18 on 72 usable photos, down from 0.24. The eye-white measure and its L* cut-off were retuned in `backlog-1` (2026-10-13), because the old brightest 40% of the whole opening was mostly lids, lashes and iris and so followed skin depth: with the irises left out, the brightest 30% and a cut-off of L* 24, the tuning set's `dark` false rejects fell from 14 to 4 (deep skin 6 of 24 usable photos to none) and its catch rate rose from 0.8812 to 0.9167, with agreement, label accuracy and the false-reject rate all better. The tuning set's `tint` false rejects rose from 8 to 12 on the new measure; the C*ab limit was re-swept on it in `backlog-2` triage (C*ab 20–32), no limit kept all four ratchets, so 22 stays (BL-50). The skin chroma range is set against the Monk Skin Tone scale (C*ab 3.8 to 27.9, hue 49° to 89°) and was left as it was. `RETAKE_TIPS` holds the copy of the approved canvas screens `BadNoFace`, `BadSmallFace`, `BadDark`, `BadTint`, `BadFilter` and `BadSeveral`; the shared heading and buttons belong to the web flow.

## Edge Cases

- Eyes closed or squinting: no eye white, so no `dark` or `tint`; the filter check still runs.
- Deep skin in good light: passes, since darkness is read from the eye whites, never from skin lightness.
- Near-gray deep skin (C*ab below 6): its unstable hue is ignored.
- A warm color filter that also yellows the sclera: reported as `tint`, with the lamp tip.
- 468 landmarks, no irises: checked the same way.
- Wrong buffer, landmark or mask length: `RangeError` naming the number, as in sampling.

## Requirements

### Requirement: The check reports at most one problem

The photo check SHALL take the same RGBA pixel buffer, width and height as color sampling, plus the landmarks of one face, or none when no face was detected. It SHALL return either no problem or exactly one of `no-face`, `small-face`, `dark`, `tint` and `filter`. The five SHALL be checked in that order, and the first that applies SHALL be the one reported. Every result SHALL also carry the measurements it was judged by: the face width in pixels, the eye-white color and the skin color, each absent when it could not be measured.

#### Scenario: A good photo

- **WHEN** a synthetic face with natural skin, neutral eye whites and no color cast is checked
- **THEN** no problem is reported, and the face width, eye-white color and skin color are all present

#### Scenario: A photo with two problems

- **WHEN** a photo is both too dark and tinted
- **THEN** only `dark` is reported

### Requirement: A missing, cut-off or small face is turned back

The check SHALL report `no-face` when no landmarks are given or when any landmark falls outside the image. It SHALL report `small-face` when the whole face is inside the image and narrower than the minimum face width. A face that is both cut off and too small SHALL be reported as `no-face`, since coming closer would cut off more of it.

#### Scenario: No face detected

- **WHEN** the check runs with no landmarks
- **THEN** `no-face` is reported and the face width is absent

#### Scenario: A face too small

- **WHEN** the face is narrower than the minimum face width
- **THEN** `small-face` is reported, with the face width

#### Scenario: A face partly out of frame

- **WHEN** some landmarks fall outside the image
- **THEN** `no-face` is reported

#### Scenario: A small face partly out of frame

- **WHEN** a face is narrower than the minimum face width and some of its landmarks fall outside the image
- **THEN** `no-face` is reported

### Requirement: A photo that passes can be sampled

When the check reports no problem, color sampling of the same pixels and landmarks SHALL return traits, and the check's result SHALL carry those traits, so the caller does not sample the photo again. A result that reports a problem SHALL carry no traits. The result's type SHALL make both rules hold at compile time: a result with no problem and no traits, or with a problem and traits, SHALL NOT typecheck, so a stand-in check (the eval's) cannot pass a photo without traits.

#### Scenario: Sampling a passed photo

- **WHEN** a photo passes the check
- **THEN** color sampling of the same input returns traits, not none

#### Scenario: A passed photo carries its traits

- **WHEN** a photo passes the check
- **THEN** the result's traits equal the traits color sampling returns for the same input

#### Scenario: A rejected photo carries no traits

- **WHEN** a photo is rejected as `dark`
- **THEN** the result carries no traits

#### Scenario: The type refuses a pass without traits

- **WHEN** a result is written with no problem and no traits, or with a problem and traits
- **THEN** it does not typecheck

### Requirement: Darkness is judged from the eye whites, not the skin

The check SHALL report `dark` when the eye whites are darker than the minimum lightness. It SHALL NOT judge darkness from skin lightness, so deep skin in good light passes. Lid, lash and iris pixels inside the eye openings SHALL NOT pull the eye white down to the skin's depth.

#### Scenario: A light-skinned face, underexposed

- **WHEN** a photo of a light-skinned face that passes is darkened to a fifth of its brightness
- **THEN** `dark` is reported

#### Scenario: A deep-skinned face in good light

- **WHEN** a face with the deepest Monk Skin Tone and bright neutral eye whites is checked
- **THEN** no problem is reported

#### Scenario: A dim indoor selfie

- **WHEN** a photo of a light-skinned face that passes is darkened to a third of its brightness, so its eye whites read L* 33 as in real indoor selfies
- **THEN** no problem is reported

#### Scenario: Deep skin with lids covering most of each eye opening

- **WHEN** a face with the deepest Monk Skin Tone in good light is checked with 478 landmarks, its dark irises filling half of each eye opening and lid-colored skin covering three quarters of the rest, the remaining quarter bright neutral sclera
- **THEN** no problem is reported

### Requirement: A color cast is judged from the eye whites

The check SHALL report `tint` when the eye whites are more colorful than the maximum eye-white chroma, in any direction.

#### Scenario: Warm lamp light

- **WHEN** a photo that passes has its blue channel scaled down so the eye whites turn yellow
- **THEN** `tint` is reported

#### Scenario: Cool light

- **WHEN** a photo that passes has its red channel scaled down so the eye whites turn blue-green
- **THEN** `tint` is reported

#### Scenario: Warm indoor light

- **WHEN** a photo that passes is warmed slightly, so its eye whites read C*ab 19 as in real indoor selfies
- **THEN** no problem is reported

### Requirement: Eye whites that cannot be measured do not reject a photo

When the eye openings hold too few pixels to measure the eye whites (eyes closed, or a squint), the check SHALL NOT report `dark` or `tint`. The eye-white measurement SHALL be absent, and the other checks SHALL still run.

#### Scenario: Eyes closed

- **WHEN** a photo that passes is checked with its eye openings collapsed to a line
- **THEN** no problem is reported and the eye-white color is absent

#### Scenario: Eyes closed in a grayscale photo

- **WHEN** a grayscale photo is checked with its eye openings collapsed to a line
- **THEN** `filter` is reported

### Requirement: A filter is judged from skin color no natural skin has

The check SHALL report `filter` when the skin color is near-gray, more saturated than the maximum skin chroma, or of a hue outside the natural skin range. Every tone of the Monk Skin Tone scale, under neutral light, SHALL pass. Skin that daylight or flash renders slightly pink-red, just below hue 0°, SHALL pass.

#### Scenario: A black-and-white photo

- **WHEN** a photo that passes is converted to grayscale
- **THEN** `filter` is reported

#### Scenario: A pink filter on the skin

- **WHEN** a photo's skin is turned magenta while its eye whites stay neutral
- **THEN** `filter` is reported

#### Scenario: Every skin tone passes

- **WHEN** a face is painted in each of the 10 Monk Skin Tone colors, with neutral eye whites
- **THEN** no problem is reported for any of them

#### Scenario: Skin reddened by dim warm light

- **WHEN** a face's skin reads hue 20°, as a webcam reads skin in dim warm light
- **THEN** no problem is reported

#### Scenario: Skin just below hue 0°

- **WHEN** a face's skin reads hue −5° at C*ab 9, as one usable daylight photo in the eval set reads
- **THEN** no problem is reported

### Requirement: Each problem has its own retake tip

Each of the five problems SHALL have its own retake tip, and so SHALL `several-faces`. The check never reports `several-faces`: the web flow detects it from the face count, and the vision call can report it too. A tip has a title, a message saying what is wrong, a tip saying how to retake, and an icon name. All six SHALL be distinct. Each of the five SHALL equal the copy of its screen on the approved MVP canvas (`BadNoFace`, `BadSmallFace`, `BadDark`, `BadTint`, `BadFilter`). The several-faces tip SHALL equal the copy approved for it on the canvas. The small-face tip SHALL also help when the photo itself is too small, since a face that already fills half of a tiny copy cannot come closer.

#### Scenario: Four bad photos, four tips

- **WHEN** a no-face, a dark, a tinted and a filtered photo are each checked
- **THEN** each reports its own problem, and the four retake tips are distinct

#### Scenario: Tips match the canvas

- **WHEN** the retake tips are read
- **THEN** each title, message, tip and icon equals the copy on its canvas screen

#### Scenario: Several faces has its own tip

- **WHEN** the several-faces tip is read
- **THEN** it differs from the other five and equals its approved canvas copy

#### Scenario: The small-face tip says to come closer

- **WHEN** the small-face tip is read
- **THEN** its title is "Face too small" and its tip starts with "Come closer"

#### Scenario: A close-up in a tiny photo

- **WHEN** a 200 px wide photo whose face fills half its width is checked
- **THEN** `small-face` is reported, and its tip also says to upload the original photo

### Requirement: Malformed input is refused

The check SHALL refuse a pixel buffer, width, height or landmark list exactly as color sampling does ({@link openspec/specs/color-sampling/spec.md#requirement-malformed-input-is-refused}), with an error naming the problem. It SHALL refuse a malformed buffer even when no landmarks are given.

#### Scenario: A short buffer with no face

- **WHEN** the pixel buffer is one byte shorter than width × height × 4 and no landmarks are given
- **THEN** the check throws an error that names the buffer length

#### Scenario: Too few landmarks

- **WHEN** 100 landmarks are given
- **THEN** the check throws an error that names the landmark count

### Requirement: The check is deterministic and leaves its input untouched

The same input SHALL give the same result on every run. The check SHALL NOT modify the pixel buffer or the landmarks it is given.

#### Scenario: One photo checked twice

- **WHEN** one photo is checked twice
- **THEN** both results are equal, measurements included

#### Scenario: The buffer after the check

- **WHEN** a photo is checked
- **THEN** its pixel buffer and landmarks are byte-for-byte what they were before
