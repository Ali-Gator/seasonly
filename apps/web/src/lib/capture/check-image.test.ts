/**
 * How `checkImage` looks for a face: once at the whole photo, then in its parts. MediaPipe is a
 * fake that finds a face lying whole in what it is shown, and the canvas a stub that remembers
 * which place of the photo was drawn on it.
 *
 * @see openspec/specs/capture-flow/spec.md
 */
import { checkPhoto } from "@seasonly/analysis";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { landmarkBox } from "./faces";
import { loadVision } from "./mediapipe";
import { checkImage } from "./photo";

vi.mock("./mediapipe", () => ({ loadPerson: vi.fn(), loadVision: vi.fn() }));
vi.mock("@seasonly/analysis", async (original) => {
  const core = await original<typeof import("@seasonly/analysis")>();
  return { ...core, checkPhoto: vi.fn(core.checkPhoto) };
});

/** A canvas, and the place of the photo at its top left corner. */
type Shown = { width: number; height: number; x: number; y: number };
/** A square face, in pixels of the photo. */
type Face = { x: number; y: number; width: number };

/** What each look was shown, and the certainty it ran at. */
let looks: (Shown & { certainty: number })[];
let certainty: number;
/** The look that throws, counted from 1. */
let throwsAt: number | undefined;
const setOptions = vi.fn((options: { minFaceDetectionConfidence: number }) => {
  certainty = options.minFaceDetectionConfidence;
  return Promise.resolve();
});

/** 468 landmarks spread over the face's box, relative to what is shown. */
const landmarksIn = (shown: Shown, face: Face) =>
  Array.from({ length: 468 }, (_, i) => ({
    x: (face.x + (face.width * (i % 18)) / 17 - shown.x) / shown.width,
    y: (face.y + (face.width * Math.floor(i / 18)) / 25 - shown.y) / shown.height,
  }));

/** Checks a `width` × `height` photo holding `faces`; the first look misses them if `missed`. */
function check(width: number, height: number, faces: Face[], missed = true) {
  vi.stubGlobal("createImageBitmap", () => Promise.resolve({ width, height, close: vi.fn() }));
  const detect = (canvas: Shown) => {
    looks.push({ ...canvas, certainty });
    if (looks.length === throwsAt) throw new Error("detect threw");
    const whole = canvas.width === width && canvas.height === height;
    return {
      faceLandmarks: faces
        .filter(
          (f) =>
            !(whole && missed) &&
            f.x >= canvas.x &&
            f.y >= canvas.y &&
            f.x + f.width <= canvas.x + canvas.width &&
            f.y + f.width <= canvas.y + canvas.height,
        )
        .map((f) => landmarksIn(canvas, f)),
    };
  };
  vi.mocked(loadVision).mockResolvedValue({
    landmarker: { detect, setOptions },
    segmenter: { segment: () => ({ close: vi.fn() }) },
  } as unknown as Awaited<ReturnType<typeof loadVision>>);
  return checkImage(new Blob());
}

/** The box of the face the core's check was given, in whole pixels of the photo. */
function checkedBox(width: number, height: number) {
  const {
    x,
    y,
    width: w,
  } = landmarkBox(vi.mocked(checkPhoto).mock.lastCall?.[0].landmarks ?? [], width, height);
  return [x, y, w].map(Math.round);
}

beforeEach(() => {
  looks = [];
  certainty = 0.5;
  throwsAt = undefined;
  vi.stubGlobal("document", {
    createElement: () => {
      const canvas = {
        width: 0,
        height: 0,
        x: 0,
        y: 0,
        getContext: () => ({
          drawImage: (_: unknown, x: number, y: number) => {
            canvas.x = 0 - x;
            canvas.y = 0 - y;
          },
          getImageData: (_x: number, _y: number, w: number, h: number) => ({
            data: new Uint8ClampedArray(w * h * 4),
          }),
        }),
        toBlob: (done: (b: Blob) => void) => done(new Blob()),
      };
      return canvas;
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("checkImage", () => {
  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-face-at-first-look} */
  it("looks once when the first look finds a face", async () => {
    const checked = await check(960, 1280, [{ x: 300, y: 400, width: 300 }], false);
    expect(looks).toHaveLength(1);
    expect(setOptions).not.toHaveBeenCalled();
    expect(checked.faceCount).toBe(1);
    expect(checkedBox(960, 1280)).toEqual([300, 400, 300]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-small-face-in-a-large-photo} */
  it("checks a face found in a part at its place in the photo", async () => {
    const checked = await check(960, 1280, [{ x: 820, y: 900, width: 130 }]);
    expect(checked.faceCount).toBe(1);
    expect(checked.measures.faceWidth).toBeCloseTo(130, 6);
    expect(checkedBox(960, 1280)).toEqual([820, 900, 130]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-photo-taken-from-too-far-away} */
  it("reports a photo whose only face is under the minimum width as small-face", async () => {
    const checked = await check(960, 1280, [{ x: 400, y: 500, width: 100 }]);
    expect(checked).toMatchObject({ faceCount: 1, problem: "small-face" });
    expect(checked.measures.faceWidth).toBeCloseTo(100, 6);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-two-people-found-only-in-parts} */
  it("counts the faces of all parts", async () => {
    const checked = await check(960, 1280, [
      { x: 20, y: 100, width: 130 },
      { x: 820, y: 900, width: 130 },
    ]);
    expect(checked).toMatchObject({ faceCount: 2, problem: "several-faces" });
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-no-face-in-any-part} */
  it("reports no face after the whole photo and its four parts, searched at 0.7", async () => {
    const checked = await check(960, 1280, []);
    expect(checked).toMatchObject({ faceCount: 0, problem: "no-face" });
    expect(looks.map((l) => [l.x, l.y, l.width, l.height, l.certainty])).toEqual([
      [0, 0, 960, 1280, 0.5],
      [0, 0, 800, 800, 0.7],
      [160, 0, 800, 800, 0.7],
      [0, 480, 800, 800, 0.7],
      [160, 480, 800, 800, 0.7],
    ]);
    expect(certainty).toBe(0.5);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-photo-too-small-to-search} */
  it("looks once at a photo too small to search", async () => {
    const checked = await check(600, 800, []);
    expect(checked).toMatchObject({ faceCount: 0, problem: "no-face" });
    expect(looks).toHaveLength(1);
    expect(setOptions).not.toHaveBeenCalled();
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-a-photo-with-no-face-at-first-look-is-searched-in-parts} */
  it("restores the certainty when a look throws", async () => {
    throwsAt = 3;
    await expect(check(960, 1280, [])).rejects.toThrow("detect threw");
    expect(looks.at(-1)?.certainty).toBe(0.7);
    expect(certainty).toBe(0.5);
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-a-photo-with-no-face-at-first-look-is-searched-in-parts} */
  it("never shows a check at the same time the certainty of the parts", async () => {
    await Promise.all([check(960, 1280, []), check(960, 1280, [])]);
    const whole = looks.filter((l) => l.height === 1280);
    expect(whole.map((l) => l.certainty)).toEqual([0.5, 0.5]);
    expect(looks).toHaveLength(10);
  });
});
