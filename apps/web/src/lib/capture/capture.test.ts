/**
 * The pure parts of the on-device check: the two-face rule, the search in parts, the crop box and
 * the events.
 * MediaPipe and the canvas run only in a browser; E2E covers them.
 *
 * @see openspec/specs/capture-flow/spec.md
 */
import { MIN_FACE_WIDTH } from "@seasonly/analysis";
import posthog from "posthog-js";
import { afterEach, describe, expect, it, vi } from "vitest";

import webPackage from "../../../package.json";

import { photoCheckedProps, track } from "./events";
import {
  type Box,
  cropBox,
  type Landmarks,
  landmarkBox,
  mergeParts,
  pickFace,
  searchParts,
} from "./faces";
import { MEDIAPIPE_VERSION } from "./mediapipe";
import { MAX_SIDE } from "./photo";

vi.mock("posthog-js", () => ({ default: { __loaded: false, capture: vi.fn() } }));

afterEach(() => {
  vi.clearAllMocks();
  posthog.__loaded = false;
});

/** A face whose landmark box spans `width` × `width` px from (x, y), in a W × H image. */
const W = 1000;
const H = 1000;
const face = (x: number, y: number, width: number) =>
  [
    { x: x / W, y: y / H },
    { x: (x + width) / W, y: (y + width) / H },
    { x: (x + width / 2) / W, y: (y + width / 3) / H },
  ] as const;

describe("pickFace", () => {
  /** {@link openspec/specs/capture-flow/spec.md#scenario-two-people} */
  it("reports several faces when both are at least the minimum width", () => {
    expect(pickFace([face(0, 0, 200), face(500, 0, 200)], W, H)).toEqual({
      severalFaces: true,
      landmarks: null,
    });
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-small-face-in-the-background} */
  it("checks only the larger face when the other is narrower than the minimum", () => {
    const big = face(100, 100, 400);
    expect(pickFace([face(800, 0, 60), big], W, H)).toEqual({
      severalFaces: false,
      landmarks: big,
    });
    expect(pickFace([big], W, H)).toEqual({ severalFaces: false, landmarks: big });
    expect(pickFace([], W, H)).toEqual({ severalFaces: false, landmarks: null });
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-two-measurable-faces-ask-for-a-retake} */
  it("uses the core's minimum face width as the threshold", () => {
    const big = face(0, 0, 400);
    expect(pickFace([big, face(600, 0, MIN_FACE_WIDTH)], W, H).severalFaces).toBe(true);
    expect(pickFace([big, face(600, 0, MIN_FACE_WIDTH - 1)], W, H).severalFaces).toBe(false);
  });
});

describe("searchParts", () => {
  /** {@link openspec/specs/capture-flow/spec.md#requirement-a-photo-with-no-face-at-first-look-is-searched-in-parts} */
  it("pins 800 px parts to the edges of the frame", () => {
    const part = (x: number, y: number, width = 800, height = 800) => ({ x, y, width, height });
    expect(searchParts(960, 1280)).toEqual([
      part(0, 0),
      part(160, 0),
      part(0, 480),
      part(160, 480),
    ]);
    expect(searchParts(1280, 960)).toEqual([
      part(0, 0),
      part(480, 0),
      part(0, 160),
      part(480, 160),
    ]);
    expect(searchParts(1280, 1280)).toEqual([
      part(0, 0),
      part(480, 0),
      part(0, 480),
      part(480, 480),
    ]);
    expect(searchParts(720, 1280)).toEqual([part(0, 0, 720), part(0, 480, 720)]);
    expect(searchParts(1280, 800)).toEqual([part(0, 0), part(480, 0)]);
    expect(searchParts(600, 801)).toEqual([part(0, 0, 600), part(0, 1, 600)]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-photo-too-small-to-search} */
  it("gives no part of a frame whose longer side is at most 800 px", () => {
    expect(searchParts(600, 800)).toEqual([]);
    expect(searchParts(800, 800)).toEqual([]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-a-photo-with-no-face-at-first-look-is-searched-in-parts} */
  it("holds every 230 × 320 box whole in some part, up to the largest frame", () => {
    /** Every 10 px, and the last place a box of `size` fits. */
    const places = (length: number, size: number) => [
      ...Array.from({ length: Math.ceil((length - size) / 10) }, (_, i) => i * 10),
      length - size,
    ];
    const missed: string[] = [];
    for (const [w, h] of [
      [960, MAX_SIDE],
      [MAX_SIDE, 960],
      [MAX_SIDE, MAX_SIDE],
      [720, MAX_SIDE],
    ] as const) {
      const parts = searchParts(w, h);
      for (const x of places(w, 230))
        for (const y of places(h, 320))
          if (
            !parts.some(
              (p) => x >= p.x && x + 230 <= p.x + p.width && y >= p.y && y + 320 <= p.y + p.height,
            )
          )
            missed.push(`${x},${y} in ${w} × ${h}`);
    }
    expect(missed.slice(0, 5)).toEqual([]);
  });
});

describe("mergeParts", () => {
  const [w, h] = [960, 1280];
  /** The parts of a 960 × 1280 frame, in the order `searchParts` gives them. */
  const part = (i: number) => searchParts(w, h)[i] as Box;
  /** A square face `width` px wide at (x, y) in the frame, as a look at `p` gives it. */
  const seen = (p: Box, x: number, y: number, width: number): Landmarks =>
    [
      [x, y],
      [x + width, y + width],
    ].map(([px = 0, py = 0]) => ({ x: (px - p.x) / p.width, y: (py - p.y) / p.height }));
  /** The merged faces as [x, y, width] in frame pixels, rounded. */
  const merged = (found: Parameters<typeof mergeParts>[0]) =>
    mergeParts(found, w, h).map((lm) => {
      const box = landmarkBox(lm, w, h);
      return [box.x, box.y, box.width].map(Math.round);
    });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-a-face-found-in-parts-is-a-face-of-the-whole-photo} */
  it("places a face at its position in the frame", () => {
    expect(merged([{ part: part(3), faces: [seen(part(3), 820, 900, 130)] }])).toEqual([
      [820, 900, 130],
    ]);
    expect(merged([{ part: part(0), faces: [] }])).toEqual([]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-one-face-in-two-parts} */
  it("counts one face in two parts once, as the wider reading", () => {
    expect(
      merged([
        { part: part(0), faces: [seen(part(0), 400, 300, 130)] },
        { part: part(1), faces: [seen(part(1), 397, 298, 134)] },
      ]),
    ).toEqual([[397, 298, 134]]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-face-cut-by-the-edge-of-a-part} */
  it("drops a face cut by a part's edge for the whole one, even a narrower one", () => {
    expect(
      merged([
        { part: part(0), faces: [seen(part(0), 690, 300, 140)] },
        { part: part(1), faces: [seen(part(1), 700, 300, 130)] },
      ]),
    ).toEqual([[700, 300, 130]]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-face-cut-by-the-edge-of-the-photo} */
  it("keeps a face past the photo's edge, and drops one past the same part's inner edge", () => {
    // Part 0 is the top left one: its left and top sides are the photo's. Part 3 mirrors it.
    const only = (i: number, x: number, y: number) =>
      merged([{ part: part(i), faces: [seen(part(i), x, y, 130)] }]);
    expect(only(0, -20, 300)).toEqual([[-20, 300, 130]]);
    expect(only(0, 300, -20)).toEqual([[300, -20, 130]]);
    expect(only(0, 690, 300)).toEqual([]);
    expect(only(0, 300, 690)).toEqual([]);
    expect(only(0, -20, 690)).toEqual([]);
    expect(only(3, 850, 900)).toEqual([[850, 900, 130]]);
    expect(only(3, 500, 1170)).toEqual([[500, 1170, 130]]);
    expect(only(3, 140, 900)).toEqual([]);
    expect(only(3, 500, 460)).toEqual([]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-two-people-found-only-in-parts} */
  it("keeps two people found in different parts, for several-faces", () => {
    const faces = mergeParts(
      [
        { part: part(0), faces: [seen(part(0), 20, 100, 130)] },
        { part: part(3), faces: [seen(part(3), 820, 900, 130)] },
      ],
      w,
      h,
    );
    expect(faces).toHaveLength(2);
    expect(pickFace(faces, w, h).severalFaces).toBe(true);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-two-people-found-only-in-parts} */
  it("keeps two people side by side when two parts hold the wider one", () => {
    expect(
      merged([
        { part: part(0), faces: [seen(part(0), 400, 300, 150)] },
        { part: part(1), faces: [seen(part(1), 400, 300, 150), seen(part(1), 700, 300, 130)] },
      ]),
    ).toEqual([
      [400, 300, 150],
      [700, 300, 130],
    ]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-two-people-whose-faces-partly-overlap} */
  it("keeps two people whose faces partly overlap, found in two parts", () => {
    const faces = mergeParts(
      [
        { part: part(0), faces: [seen(part(0), 400, 300, 130)] },
        { part: part(1), faces: [seen(part(1), 460, 300, 130)] },
      ],
      w,
      h,
    );
    expect(faces).toHaveLength(2);
    expect(pickFace(faces, w, h).severalFaces).toBe(true);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-two-people-whose-faces-partly-overlap} */
  it("keeps two people whose faces partly overlap, found in one part", () => {
    const faces = mergeParts(
      [{ part: part(0), faces: [seen(part(0), 400, 300, 130), seen(part(0), 460, 300, 130)] }],
      w,
      h,
    );
    expect(faces).toHaveLength(2);
    expect(pickFace(faces, w, h).severalFaces).toBe(true);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-one-face-in-two-parts} */
  it("counts one face once when its two readings are 12 px apart", () => {
    expect(
      merged([
        { part: part(0), faces: [seen(part(0), 400, 300, 130)] },
        { part: part(1), faces: [seen(part(1), 412, 300, 130)] },
      ]),
    ).toHaveLength(1);
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-two-measurable-faces-ask-for-a-retake} */
  it("keeps a small bystander beside a larger face, for pickFace to pass over", () => {
    const faces = mergeParts(
      [{ part: part(0), faces: [seen(part(0), 340, 60, 60), seen(part(0), 300, 300, 150)] }],
      w,
      h,
    );
    expect(faces).toHaveLength(2);
    expect(pickFace(faces, w, h)).toEqual({ severalFaces: false, landmarks: faces[0] });
    expect(landmarkBox(faces[0] ?? [], w, h).width).toBeCloseTo(150, 6);
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-two-measurable-faces-ask-for-a-retake} */
  it("keeps the two widest of three faces", () => {
    expect(
      merged([
        { part: part(0), faces: [seen(part(0), 20, 100, 125), seen(part(0), 500, 100, 140)] },
        { part: part(2), faces: [seen(part(2), 20, 900, 150)] },
      ]),
    ).toEqual([
      [20, 900, 150],
      [500, 100, 140],
    ]);
  });
});

describe("cropBox", () => {
  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-large-photo} */
  it("holds the whole face box, stays in the image and scales to at most 512 px", () => {
    const [w, h] = [3000, 4000];
    const lm = [
      { x: 900 / w, y: 1400 / h },
      { x: 2100 / w, y: 2900 / h },
    ];
    const faceBox = landmarkBox(lm, w, h);
    expect(faceBox).toEqual({ x: 900, y: 1400, width: 1200, height: 1500 });
    const box = cropBox(faceBox, w, h);
    expect(box.x).toBeLessThanOrEqual(900);
    expect(box.y).toBeLessThanOrEqual(1400);
    expect(box.x + box.width).toBeGreaterThanOrEqual(2100);
    expect(box.y + box.height).toBeGreaterThanOrEqual(2900);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(w);
    expect(box.y + box.height).toBeLessThanOrEqual(h);
    expect(Math.max(box.outWidth, box.outHeight)).toBe(512);
    expect(box.outWidth / box.outHeight).toBeCloseTo(box.width / box.height, 2);
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-only-a-face-crop-is-uploaded} */
  it("clamps at the image edge and never scales a small crop up", () => {
    const box = cropBox({ x: 0, y: 10, width: 100, height: 120 }, 200, 300);
    expect(box.x).toBe(0);
    expect(box.y).toBe(0);
    expect(box.outWidth).toBe(box.width);
    expect(box.outHeight).toBe(box.height);
  });
});

describe("events", () => {
  /** {@link openspec/specs/capture-flow/spec.md#requirement-each-photo-check-is-reported-without-photo-data} */
  it("sends nothing while PostHog is off, and sends when it is on", () => {
    track("photo_checked", { problem: null });
    expect(posthog.capture).not.toHaveBeenCalled();
    posthog.__loaded = true;
    track("photo_checked", { problem: null });
    expect(posthog.capture).toHaveBeenCalledWith("photo_checked", { problem: null });
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-dark-photo} */
  it("reports a dark photo's measures and nothing of the image", () => {
    const eyeWhite = { L: 38, a: 1, b: 3 };
    const props = photoCheckedProps({
      problem: "dark",
      faceCount: 1,
      measures: { faceWidth: 412.5, eyeWhite, skin: { L: 40, a: 12, b: 18 } },
      attempt: 1,
      source: "upload",
    });
    expect(props).toEqual({
      problem: "dark",
      face_count: 1,
      face_width: 413,
      eye_white_lab: eyeWhite,
      skin_lab: { L: 40, a: 12, b: 18 },
      attempt: 1,
      source: "upload",
    });
    expect(Object.keys(props).join(" ")).not.toMatch(/pixel|landmark|image|crop|mask/);
  });

  const pass = {
    problem: null,
    faceCount: 1,
    measures: { faceWidth: 300, eyeWhite: { L: 80, a: 0, b: 2 }, skin: { L: 62, a: 14, b: 20 } },
    attempt: 1,
    source: "camera",
  } as const;

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-passing-photo-whose-outline-is-late} */
  it("reports a late outline with no outline time", () => {
    const props = photoCheckedProps({ ...pass, outline: "late" });
    expect(props.outline).toBe("late");
    expect(props).not.toHaveProperty("outline_ms");
    expect(Object.keys(props).join(" ")).not.toMatch(/pixel|landmark|image|crop|mask/);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-passing-photo-whose-outline-is-made} */
  it("reports a made outline with its time in whole milliseconds", () => {
    const props = photoCheckedProps({ ...pass, outline: "made", outlineMs: 412 });
    expect(props.outline).toBe("made");
    expect(props.outline_ms).toBe(412);
    expect(Number.isInteger(props.outline_ms)).toBe(true);
    expect(Object.keys(props).join(" ")).not.toMatch(/pixel|landmark|image|crop|mask/);
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-each-photo-check-is-reported-without-photo-data} */
  it("reports neither outline property for a rejected photo", () => {
    const props = photoCheckedProps({ ...pass, problem: "dark" });
    expect(props).not.toHaveProperty("outline");
    expect(props).not.toHaveProperty("outline_ms");
  });
});

describe("MediaPipe assets", () => {
  /** {@link openspec/specs/capture-flow/spec.md#requirement-every-photo-is-checked-on-the-device-before-anything-is-uploaded} */
  it("loads the wasm of the exact installed version", () => {
    expect(webPackage.dependencies["@mediapipe/tasks-vision"]).toMatch(/^\d+\.\d+\.\d+$/);
    expect(MEDIAPIPE_VERSION).toBe(webPackage.dependencies["@mediapipe/tasks-vision"]);
  });
});
