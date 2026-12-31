/**
 * The retake tip for each photo problem, verbatim from the approved MVP canvas
 * (https://claude.ai/artifact/Q83bgjLjtYk2sS1ovCffy3): the danger note's title and message, and
 * the retake-tip note's text and icon, on BadNoFace, BadSmallFace, BadDark, BadTint and BadFilter.
 * The shared heading and the Retake and Upload buttons belong to the screen, not to a problem.
 * `several-faces` never comes out of `checkPhoto`: the web flow finds it from the face count and
 * the vision call can report it. Its copy is BadSeveral on the canvas, approved 2026-10-03.
 *
 * @see openspec/specs/photo-check/spec.md
 */
import type { PhotoProblem } from "./index.ts";

export interface RetakeTip {
  title: string;
  /** What is wrong. */
  message: string;
  /** How to retake. */
  tip: string;
  icon: "info" | "sun" | "camera";
}

/** Every reason a photo is sent back for a retake. */
export type RetakeReason = PhotoProblem | "several-faces";

export const RETAKE_TIPS: Record<RetakeReason, RetakeTip> = {
  "no-face": {
    title: "No face found",
    message: "We couldn't find a face in this photo.",
    tip: "Hold the phone at eye level, with your whole face in the frame and your hair off your forehead.",
    icon: "info",
  },
  "small-face": {
    title: "Face too small",
    message: "Your face is too small in this photo to read your colors.",
    tip: "Come closer, so your face fills about half the width of the frame. If it already does, this copy is too small: upload the original photo.",
    icon: "camera",
  },
  dark: {
    title: "Too dark",
    message: "This photo is too dark to read your skin tone.",
    tip: "Move closer to a window and face it. Turn off the lamps, so daylight does the work.",
    icon: "sun",
  },
  tint: {
    title: "Tinted light",
    message:
      "The light in this photo has a color cast, from a lamp or a colored wall. It shifts your skin tone, so your result would be off.",
    tip: "Stand by a window in daylight, away from lamps and colored walls. A cloudy day works best.",
    icon: "sun",
  },
  filter: {
    title: "Filter detected",
    message: "Your photo looks filtered. Filters shift skin tone, so your result would be off.",
    tip: "Try one straight from the camera. Turn off beauty mode and portrait effects first.",
    icon: "camera",
  },
  "several-faces": {
    title: "More than one face",
    message: "We found more than one face in this photo.",
    tip: "Take it on your own, with nobody else close to you in the frame.",
    icon: "camera",
  },
};
