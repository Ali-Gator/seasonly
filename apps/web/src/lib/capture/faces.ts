import { MIN_FACE_WIDTH } from "@seasonly/analysis";

/**
 * Face geometry for the on-device check: which face to check, where to look again when the first
 * look finds none, and the crop that is uploaded.
 *
 * @see openspec/specs/capture-flow/spec.md
 */
export type Landmarks = readonly { x: number; y: number }[];

/** Pixels. */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The landmarks' bounding box in pixels. */
export function landmarkBox(landmarks: Landmarks, width: number, height: number): Box {
  const xs = landmarks.map((p) => p.x * width);
  const ys = landmarks.map((p) => p.y * height);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/**
 * Largest face first. A second face at least the core's minimum width is `several-faces`;
 * a narrower one, such as a blurred person behind, is ignored.
 *
 * {@link openspec/specs/capture-flow/spec.md#requirement-two-measurable-faces-ask-for-a-retake}
 */
export function pickFace(
  faces: readonly Landmarks[],
  width: number,
  height: number,
): { severalFaces: boolean; landmarks: Landmarks | null } {
  const ranked = faces
    .map((landmarks) => ({ landmarks, w: landmarkBox(landmarks, width, height).width }))
    .sort((a, b) => b.w - a.w);
  if ((ranked[1]?.w ?? 0) >= MIN_FACE_WIDTH) return { severalFaces: true, landmarks: null };
  return { severalFaces: false, landmarks: ranked[0]?.landmarks ?? null };
}

/** The landmarker's certainty for the first look: MediaPipe's default, restored after a search. */
export const FACE_CERTAINTY = 0.5;
/**
 * Its certainty for the search in parts. Measured (backlog-25): at 0.5 it took three hands for a
 * face, at 0.7 none, and 47 of 47 faces the first look had missed were still found.
 */
export const PART_CERTAINTY = 0.7;
/**
 * Two readings that share more than this much of the area they cover together are one face.
 * Measured (backlog-26): the lowest pair of one face, both wide enough to count, shared 0.685.
 * The limit leaves room under it, since turning back a good selfie is the worse error.
 */
const SAME_FACE_OVERLAP = 0.5;
/**
 * Pixels. The longer side of a part, and of the largest frame the first look needs no help with:
 * in 600 × 800 it found a 122 px face every time (backlog-25).
 */
const PART_SIDE = 800;

/** Where the parts start along a side: at both its ends, or once when one part spans it. */
const starts = (length: number) => (length > PART_SIDE ? [0, length - PART_SIDE] : [0]);

/**
 * The parts to look in when the first look at the frame finds no face; none for a frame small
 * enough for that look to be trusted. Two a side cover a frame of up to 1280 px and overlap by at
 * least 320 px, so a face up to about 230 px wide lies whole in one.
 *
 * {@link openspec/specs/capture-flow/spec.md#requirement-a-photo-with-no-face-at-first-look-is-searched-in-parts}
 */
export function searchParts(width: number, height: number): Box[] {
  if (Math.max(width, height) <= PART_SIDE) return [];
  return starts(height).flatMap((y) =>
    starts(width).map((x) => ({
      x,
      y,
      width: Math.min(width, PART_SIDE),
      height: Math.min(height, PART_SIDE),
    })),
  );
}

/** The area two boxes share, over the area they cover together. */
const overlap = (a: Box, b: Box) => {
  const x = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const y = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  const shared = Math.max(0, x) * Math.max(0, y);
  return shared / (a.width * a.height + b.width * b.height - shared);
};

/**
 * The faces found in the parts, each part's landmarks relative to it, as faces of the frame: the
 * two widest, widest first. A face cut by a part's edge inside the frame is left out, since a
 * neighboring part holds it whole; one past the frame's own edge stays, for the core to refuse.
 * A face that shares more than half of the area it covers together with a kept one is that face
 * again.
 *
 * {@link openspec/specs/capture-flow/spec.md#requirement-a-face-found-in-parts-is-a-face-of-the-whole-photo}
 */
export function mergeParts(
  found: readonly { part: Box; faces: readonly Landmarks[] }[],
  width: number,
  height: number,
): Landmarks[] {
  const ranked = found
    .flatMap(({ part, faces }) =>
      faces
        .filter(
          (landmarks) =>
            !landmarks.some(
              (p) =>
                (p.x < 0 && part.x > 0) ||
                (p.y < 0 && part.y > 0) ||
                (p.x > 1 && part.x + part.width < width) ||
                (p.y > 1 && part.y + part.height < height),
            ),
        )
        .map((landmarks) =>
          landmarks.map((p) => ({
            x: (part.x + p.x * part.width) / width,
            y: (part.y + p.y * part.height) / height,
          })),
        ),
    )
    .map((landmarks) => ({ landmarks, box: landmarkBox(landmarks, width, height) }))
    .sort((a, b) => b.box.width - a.box.width);
  const kept: typeof ranked = [];
  for (const face of ranked) {
    const again = kept.some(({ box }) => overlap(box, face.box) > SAME_FACE_OVERLAP);
    if (!again) kept.push(face);
  }
  return kept.slice(0, 2).map(({ landmarks }) => landmarks);
}

const MARGIN = 0.3;
const MAX_SIDE = 512;

/**
 * The face box widened by 30 % on every side, clamped to the image, in whole pixels, and the
 * size it is drawn at: at most 512 px on its longer side, never scaled up.
 *
 * {@link openspec/specs/capture-flow/spec.md#requirement-only-a-face-crop-is-uploaded}
 */
export function cropBox(face: Box, width: number, height: number) {
  const x = Math.max(0, Math.floor(face.x - face.width * MARGIN));
  const y = Math.max(0, Math.floor(face.y - face.height * MARGIN));
  const right = Math.min(width, Math.ceil(face.x + face.width * (1 + MARGIN)));
  const bottom = Math.min(height, Math.ceil(face.y + face.height * (1 + MARGIN)));
  const box = { x, y, width: right - x, height: bottom - y };
  const scale = Math.min(1, MAX_SIDE / Math.max(box.width, box.height));
  return {
    ...box,
    outWidth: Math.round(box.width * scale),
    outHeight: Math.round(box.height * scale),
  };
}
