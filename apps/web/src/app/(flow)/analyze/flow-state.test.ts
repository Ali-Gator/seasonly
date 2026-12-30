/**
 * The /analyze step machine. Each transition either pushes a history entry or replaces the
 * current one; Back pops. The component maps these onto the browser's history.
 *
 * @see openspec/specs/capture-flow/spec.md
 */
import { describe, expect, it } from "vitest";

import type { CheckedPhoto } from "@/lib/capture/photo";

import {
  type FlowEvent,
  type FlowState,
  initialState,
  type PassedPhoto,
  presetAnswers,
  reduce,
  stepProgress,
  toFormData,
} from "./flow-state";

const run = (events: FlowEvent[], state: FlowState = initialState()) =>
  events.reduce(reduce, state);

const crop = new Blob([new Uint8Array([0xff, 0xd8, 0xff])], { type: "image/jpeg" });
const PASS: PassedPhoto = {
  traits: { temperature: 0.4, value: 0, clarity: -0.8 },
  crop,
  cropUrl: "blob:crop",
};
const passed: FlowEvent = {
  type: "checked",
  id: 1,
  problem: null,
  photo: PASS,
  previewUrl: "blob:p",
};
const failed = (problem: "dark" | "no-face" = "dark"): FlowEvent => ({
  type: "checked",
  id: 1,
  problem,
  photo: null,
  previewUrl: "blob:p",
});
const answerAll: FlowEvent[] = [
  { type: "answer", question: "veins", value: "green" },
  { type: "next" },
  { type: "answer", question: "jewelry", value: "gold" },
  { type: "next" },
  { type: "answer", question: "sun", value: "tan" },
  { type: "next" },
  { type: "answer", question: "hair", value: "unsure" },
  { type: "next" },
];
/** Guide → upload → pass → quiz done → analyzing. */
const toAnalyzing: FlowEvent[] = [{ type: "checking", id: 1 }, passed, ...answerAll];

describe("history", () => {
  /** {@link openspec/specs/capture-flow/spec.md#scenario-back-inside-the-quiz} */
  it("goes back from question 2 to question 1", () => {
    const q2 = run([{ type: "checking", id: 1 }, passed, ...answerAll.slice(0, 2)]);
    expect(q2.step).toEqual({ name: "quiz", question: 1 });
    expect(reduce(q2, { type: "back" }).step).toEqual({ name: "quiz", question: 0 });
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-back-from-the-reveal} */
  it("replaces analyzing with its outcome, so Back from the reveal gives question 4", () => {
    const analyzing = run(toAnalyzing);
    expect(analyzing.step.name).toBe("analyzing");
    const reveal = reduce(analyzing, {
      type: "analyzed",
      response: {
        kind: "result",
        reportId: null,
        season: "soft-autumn",
        agreement: "agree",
        confidence: 0.5,
        photo: null,
        text: "cap-unavailable",
      },
    });
    expect(reveal.step.name).toBe("reveal");
    expect(reveal.trail).toHaveLength(analyzing.trail.length);
    expect(reduce(reveal, { type: "back" }).step).toEqual({ name: "quiz", question: 3 });
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-reload} */
  it("starts at the photo guide", () => {
    expect(initialState().step).toEqual({ name: "guide" });
    expect(initialState().trail).toEqual([]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-the-flow-stays-on-one-url-and-back-returns-to-the-previous-step} */
  it("replaces the check with its outcome, so Back from the quiz skips it", () => {
    const quiz = run([{ type: "open-camera" }, { type: "checking", id: 1 }, passed]);
    expect(quiz.step).toEqual({ name: "quiz", question: 0 });
    expect(reduce(quiz, { type: "back" }).step).toEqual({ name: "capture" });
  });

  it("ignores an answer that arrives after Back left analyzing", () => {
    const back = reduce(run(toAnalyzing), { type: "back" });
    expect(reduce(back, { type: "failed" })).toBe(back);
  });
});

describe("a passing photo", () => {
  /**
   * {@link openspec/specs/capture-flow/spec.md#scenario-a-good-photo}
   * {@link openspec/specs/capture-flow/spec.md#requirement-nothing-leaves-the-device-before-the-quiz-is-finished}
   */
  it("goes straight to the quiz, and builds the request only when the quiz is done", () => {
    const quiz = run([{ type: "checking", id: 1 }, passed]);
    expect(quiz.step).toEqual({ name: "quiz", question: 0 });
    expect(quiz.request).toBeNull();
    expect(run(answerAll, quiz).request?.photo).toBe(PASS);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-good-retake-after-the-quiz} */
  it("goes straight to analyzing with its crop once the quiz is done", () => {
    const reveal = reduce(
      run([
        { type: "checking", id: 1 },
        failed(),
        { type: "checking", id: 1 },
        failed(),
        { type: "quiz-only" },
        ...answerAll,
      ]),
      {
        type: "analyzed",
        response: {
          kind: "result",
          reportId: null,
          season: "soft-autumn",
          agreement: "quiz-only",
          confidence: 0.5,
          photo: null,
          text: "cap-unavailable",
        },
      },
    );
    const again = run(
      [{ type: "retake" }, { type: "checking", id: 2 }, { ...passed, id: 2 }],
      reveal,
    );
    expect(again.step.name).toBe("analyzing");
    expect(again.quizOnly).toBe(false);
    expect(again.request?.photo).toBe(PASS);
  });
});

describe("retakes", () => {
  /** {@link openspec/specs/capture-flow/spec.md#scenario-first-failure} */
  it("offers only a retake and an upload after the first failure", () => {
    expect(run([{ type: "checking", id: 1 }, failed()]).step).toEqual({
      name: "retake",
      problem: "dark",
      offerQuizOnly: false,
      previewUrl: "blob:p",
    });
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-photo-taken-from-too-far-away} */
  it("asks for a retake of a photo whose face is too small", () => {
    const state = run([
      { type: "checking", id: 1 },
      { type: "checked", id: 1, problem: "small-face", photo: null, previewUrl: "blob:p" },
    ]);
    expect(state.step).toMatchObject({ name: "retake", problem: "small-face" });
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-second-failure-in-a-row} */
  it("offers to continue without a photo after the second failure in a row, until a pass", () => {
    const twice = run([
      { type: "checking", id: 1 },
      failed(),
      { type: "checking", id: 1 },
      failed("no-face"),
    ]);
    expect(twice.step).toMatchObject({ name: "retake", problem: "no-face", offerQuizOnly: true });
    const reset = run(
      [{ type: "checking", id: 1 }, passed, { type: "checking", id: 1 }, failed()],
      twice,
    );
    expect(reset.step).toMatchObject({ name: "retake", offerQuizOnly: false });
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-continuing-without-a-photo} */
  it("sends the answers only on the quiz-only path", () => {
    const state = run([
      { type: "checking", id: 1 },
      failed(),
      { type: "checking", id: 1 },
      failed(),
      { type: "quiz-only" },
      ...answerAll,
    ]);
    expect(state.step.name).toBe("analyzing");
    expect(state.request).toEqual({
      answers: { veins: "green", jewelry: "gold", sun: "tan", hair: "unsure" },
      photo: null,
    });
    const form = toFormData(state.request ?? { answers: {}, photo: PASS });
    expect([...form.keys()]).toEqual(["answers"]);
  });

  it("sends the answers, the traits and the crop with a photo", () => {
    const form = toFormData(run(toAnalyzing).request ?? { answers: {}, photo: null });
    expect([...form.keys()]).toEqual(["answers", "traits", "crop"]);
    expect(JSON.parse(form.get("traits") as string)).toEqual(PASS.traits);
  });
});

describe("the crop's outline", () => {
  const mask = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-the-quiz-is-finished-with-an-outline} */
  it("sends the outline as mask.png after the crop", () => {
    const form = toFormData({ answers: {}, photo: { ...PASS, mask } });
    expect([...form.keys()]).toEqual(["answers", "traits", "crop", "mask"]);
    const sent = form.get("mask");
    expect(sent).toBeInstanceOf(Blob);
    expect((sent as File).name).toBe("mask.png");
    expect((sent as Blob).type).toBe("image/png");
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-no-person-segmenter} */
  it("sends no mask part for a photo without an outline", () => {
    const form = toFormData({ answers: {}, photo: { ...PASS, mask: null } });
    expect([...form.keys()]).toEqual(["answers", "traits", "crop"]);
  });
});

describe("quiz", () => {
  /** {@link openspec/specs/quiz/spec.md#scenario-a-fresh-question} */
  it("selects nothing on a fresh question and blocks Next until an answer", () => {
    const q2 = run([{ type: "checking", id: 1 }, passed, ...answerAll.slice(0, 2)]);
    expect(q2.answers.jewelry).toBeUndefined();
    expect(reduce(q2, { type: "next" })).toBe(q2);
  });

  /** {@link openspec/specs/quiz/spec.md#scenario-back-to-an-answered-question} */
  it("keeps an answer through Back", () => {
    const q3 = run([{ type: "checking", id: 1 }, passed, ...answerAll.slice(0, 4)]);
    const back = reduce(q3, { type: "back" });
    expect(back.step).toEqual({ name: "quiz", question: 1 });
    expect(back.answers.jewelry).toBe("gold");
  });

  /** {@link openspec/specs/quiz/spec.md#scenario-a-retake-after-the-quiz} */
  it("keeps the answers through a rejection and goes straight to analyzing after a retake", () => {
    const rejected = reduce(run(toAnalyzing), {
      type: "analyzed",
      response: { kind: "rejected", problem: "several-faces" },
    });
    expect(rejected.step).toMatchObject({ name: "retake", problem: "several-faces" });
    const again = run([{ type: "retake" }, { type: "checking", id: 1 }, passed], rejected);
    expect(again.step.name).toBe("analyzing");
    expect(again.request?.answers).toEqual(run(toAnalyzing).request?.answers);
  });

  /** {@link openspec/specs/season-reveal/spec.md#scenario-retake-from-the-reveal} */
  it("keeps the answers through Retake my photo", () => {
    const reveal = reduce(run(toAnalyzing), {
      type: "analyzed",
      response: {
        kind: "result",
        reportId: "x",
        season: "soft-autumn",
        agreement: "agree",
        confidence: 0.5,
        photo: "ok",
        text: "personal",
      },
    });
    const capture = reduce(reveal, { type: "retake" });
    expect(capture.step).toEqual({ name: "capture" });
    expect(capture.answers).toEqual(reveal.answers);
  });

  /** {@link openspec/specs/season-reveal/spec.md#requirement-quiz-answers-with-nothing-to-classify-show-a-no-result-screen} */
  it("shows no-result, and Change my answers returns to question 1", () => {
    const none = reduce(run(toAnalyzing), {
      type: "analyzed",
      response: { kind: "no-result", reason: "answers-cancel" },
    });
    expect(none.step).toEqual({ name: "no-result", reason: "answers-cancel" });
    expect(reduce(none, { type: "change-answers" }).step).toEqual({ name: "quiz", question: 0 });
  });
});

describe("errors", () => {
  /** {@link openspec/specs/season-reveal/spec.md#scenario-the-route-fails} */
  it("shows the error screen on a failure, and Try again re-sends the same request", () => {
    const analyzing = run(toAnalyzing);
    const error = reduce(analyzing, { type: "failed" });
    expect(error.step).toEqual({ name: "error" });
    const retry = reduce(error, { type: "try-again" });
    expect(retry.step.name).toBe("analyzing");
    expect(retry.request).toBe(analyzing.request);
    expect(retry.attempt).toBe(analyzing.attempt + 1);
    expect(reduce(retry, { type: "back" }).step).toEqual({ name: "quiz", question: 3 });
  });
});

describe("step progress", () => {
  /** {@link openspec/specs/quiz/spec.md#requirement-four-questions-in-canvas-order} */
  it("marks Photo before the quiz, Quiz in the quiz and Result while analyzing, none on the reveal", () => {
    expect(stepProgress({ name: "guide" })).toBe(0);
    expect(stepProgress({ name: "quiz", question: 2 })).toBe(1);
    expect(stepProgress({ name: "analyzing" })).toBe(2);
    expect(stepProgress({ name: "reveal", result: {} as never })).toBeNull();
  });
});

describe("review fixes", () => {
  /** {@link openspec/specs/capture-flow/spec.md#scenario-leaving-during-the-quiz} */
  it("Back from the quiz to the guide sends nothing", () => {
    const q3 = run([{ type: "checking", id: 1 }, passed, ...answerAll.slice(0, 4)]);
    expect(q3.step).toEqual({ name: "quiz", question: 2 });
    const guide = run([{ type: "back" }, { type: "back" }, { type: "back" }], q3);
    expect(guide.step).toEqual({ name: "guide" });
    expect(guide.request).toBeNull();
    expect(guide.attempt).toBe(0);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-first-failure} */
  it("asks for a new photo, not a quiz-only send, after Back from a rejection", () => {
    const rejected = reduce(run(toAnalyzing), {
      type: "analyzed",
      response: { kind: "rejected", problem: "no-face" },
    });
    const state = run([{ type: "back" }, { type: "next" }], rejected);
    expect(state.step).toEqual({ name: "capture" });
    const again = run(
      [
        { type: "checking", id: 2 },
        { ...passed, id: 2 },
      ],
      state,
    );
    expect(again.step.name).toBe("analyzing");
    expect(again.request?.photo).toBe(PASS);
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-every-photo-is-checked-on-the-device-before-anything-is-uploaded} */
  it("drops a result from an earlier check and a second tap while checking", () => {
    const first = run([{ type: "checking", id: 1 }]);
    expect(reduce(first, { type: "checking", id: 2 })).toBe(first);
    const second = run([{ type: "back" }, { type: "checking", id: 2 }], first);
    expect(reduce(second, passed)).toBe(second);
    expect(reduce(second, { ...passed, id: 2 }).step).toEqual({ name: "quiz", question: 0 });
  });
});

describe("report delivery", () => {
  const result = (reportId: string | null) =>
    ({
      kind: "result",
      reportId,
      season: "soft-autumn",
      agreement: "agree",
      confidence: 0.5,
      photo: "ok",
      text: "personal",
    }) as const;
  const revealWith = (reportId: string | null) =>
    reduce(run(toAnalyzing), { type: "analyzed", response: result(reportId) });

  /** {@link openspec/specs/email-capture/spec.md#scenario-back-from-the-email-step} */
  it("opens the email step from the reveal as a new entry, and Back returns to the reveal", () => {
    const reveal = revealWith("k7m2qxAAAAAAAAAAAAAAAA");
    const email = reduce(reveal, { type: "open-email" });
    expect(email.step).toEqual({ name: "email", result: result("k7m2qxAAAAAAAAAAAAAAAA") });
    expect(email.trail).toHaveLength(reveal.trail.length + 1);
    expect(stepProgress(email.step)).toBeNull();
    expect(reduce(email, { type: "back" }).step).toEqual(reveal.step);
  });

  /** {@link openspec/specs/email-capture/spec.md#requirement-the-full-report-needs-an-email-address} */
  it("does not open the email step without a report id", () => {
    const reveal = revealWith(null);
    expect(reduce(reveal, { type: "open-email" })).toBe(reveal);
  });

  /** {@link openspec/specs/season-reveal/spec.md#scenario-trying-again} */
  it("re-sends the same request from a reveal with no report id", () => {
    const analyzing = run(toAnalyzing);
    const reveal = reduce(analyzing, { type: "analyzed", response: result(null) });
    const retry = reduce(reveal, { type: "try-again" });
    expect(retry.step.name).toBe("analyzing");
    expect(retry.request).toBe(analyzing.request);
    expect(retry.attempt).toBe(analyzing.attempt + 1);
    expect(reduce(revealWith("k7m2qxAAAAAAAAAAAAAAAA"), { type: "try-again" }).step.name).toBe(
      "reveal",
    );
  });
});

describe("a refused request", () => {
  /** {@link openspec/specs/season-reveal/spec.md#scenario-the-route-refuses-the-request} */
  it("keeps a 403 on the error step, marked blocked", () => {
    const blocked = reduce(run(toAnalyzing), { type: "failed", blocked: true });
    expect(blocked.step).toEqual({ name: "error", blocked: true });
  });

  /** {@link openspec/specs/season-reveal/spec.md#scenario-the-route-fails} */
  it("leaves any other failure an ordinary error", () => {
    const failed = reduce(run(toAnalyzing), { type: "failed", blocked: false });
    expect(failed.step).toEqual({ name: "error" });
  });
});

describe("the checked types", () => {
  /** {@link openspec/specs/capture-flow/spec.md#scenario-the-type-refuses-a-pass-without-its-photo} */
  it("refuses, in its type, a pass without its photo and a problem with one", () => {
    const photo = {
      faceCount: 1,
      measures: { faceWidth: null, eyeWhite: null, skin: null },
      preview: crop,
    };
    const event = { type: "checked", id: 1, previewUrl: null } as const;
    // Read below: an unused-local error (even `_`-prefixed) would satisfy the directive and hide a regression.
    // @ts-expect-error a pass must carry traits and a crop
    const passWithoutCrop: CheckedPhoto = { ...photo, problem: null, traits: null, crop: null };
    // @ts-expect-error a passed check must carry its photo
    const passedWithoutPhoto: FlowEvent = { ...event, problem: null, photo: null };
    // @ts-expect-error a rejection must carry no photo
    const darkWithPhoto: FlowEvent = { ...event, problem: "dark", photo: PASS };
    // @ts-expect-error a rejection must carry no crop
    const darkWithCrop: CheckedPhoto = { ...photo, problem: "dark", crop };
    expect(passWithoutCrop.crop).toBeNull();
    expect(passedWithoutPhoto.type).toBe("checked");
    expect(darkWithPhoto.type).toBe("checked");
    expect(darkWithCrop.crop).toBe(crop);
  });
});

describe("opening on the camera", () => {
  /** {@link openspec/specs/capture-flow/spec.md#scenario-opening-on-the-camera} */
  it("replaces the opening guide with the capture step, adding no history entry", () => {
    const opened = reduce(initialState(), { type: "start-camera" });
    expect(opened.step).toEqual({ name: "capture" });
    expect(opened.trail).toEqual([]);
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-the-landings-camera-link-opens-the-flow-on-the-camera} */
  it("changes nothing once the flow has left the opening guide", () => {
    const quiz = run([{ type: "checking", id: 1 }, passed]);
    expect(quiz.step.name).toBe("quiz");
    expect(reduce(quiz, { type: "start-camera" })).toBe(quiz);
    const opened = reduce(initialState(), { type: "start-camera" });
    expect(reduce(opened, { type: "start-camera" })).toBe(opened);
    const deeper = run([{ type: "open-camera" }]);
    expect(reduce(deeper, { type: "start-camera" })).toBe(deeper);
  });
});

describe("answers from the quiz page", () => {
  const ANSWERS = { veins: "green", jewelry: "gold", sun: "burn-tan", hair: "dark" } as const;
  const preset: FlowEvent = { type: "preset-answers", answers: ANSWERS };

  /** {@link openspec/specs/capture-flow/spec.md#scenario-opening-with-the-quiz-pages-answers} */
  it("reads the four answers from the address, unsure included, and ignores other pairs", () => {
    expect(
      presetAnswers("?veins=green&jewelry=gold&sun=burn-tan&hair=dark&utm_source=tiktok"),
    ).toEqual(ANSWERS);
    expect(presetAnswers("?veins=unsure&jewelry=unsure&sun=unsure&hair=unsure")).toEqual({
      veins: "unsure",
      jewelry: "unsure",
      sun: "unsure",
      hair: "unsure",
    });
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-an-answer-the-core-does-not-accept} */
  it("takes none of them when one is refused or missing", () => {
    expect(presetAnswers("?veins=purple&jewelry=gold&sun=burn-tan&hair=dark")).toBeNull();
    expect(presetAnswers("?veins=green&jewelry=gold&sun=burn-tan")).toBeNull();
    expect(presetAnswers("")).toBeNull();
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-opening-with-the-quiz-pages-answers} */
  it("keeps the guide on screen, with the answers kept and the quiz done", () => {
    const opened = reduce(initialState(), preset);
    expect(opened.step).toEqual({ name: "guide" });
    expect(opened.trail).toEqual([]);
    expect(opened.answers).toEqual(ANSWERS);
    expect(opened.quizDone).toBe(true);
    expect(opened.attempt).toBe(0);
  });

  /** {@link openspec/specs/capture-flow/spec.md#requirement-answers-from-the-quiz-page-skip-the-quiz} */
  it("changes nothing once the flow has left the opening guide", () => {
    const deeper = run([{ type: "open-camera" }]);
    expect(reduce(deeper, preset)).toBe(deeper);
    const opened = reduce(initialState(), { type: "start-camera" });
    expect(reduce(opened, preset)).toBe(opened);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-the-router-sync-after-ignored-answers} */
  it("returns the same state for ignored answers", () => {
    const opening = initialState();
    expect(reduce(opening, { type: "preset-answers", answers: null })).toBe(opening);
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-a-passing-photo-goes-straight-to-the-analysis} */
  it("sends the analysis with those answers when a photo passes", () => {
    const sent = run([preset, { type: "checking", id: 1 }, passed]);
    expect(sent.step).toEqual({ name: "analyzing" });
    expect(sent.request).toEqual({ answers: ANSWERS, photo: PASS });
  });

  /** {@link openspec/specs/capture-flow/spec.md#scenario-the-quiz-only-path-keeps-the-answers} */
  it("sends them with no crop on the quiz-only path", () => {
    const sent = run([
      preset,
      { type: "checking", id: 1 },
      failed(),
      { type: "checking", id: 1 },
      failed(),
      { type: "quiz-only" },
    ]);
    expect(sent.step).toEqual({ name: "analyzing" });
    expect(sent.request).toEqual({ answers: ANSWERS, photo: null });
  });
});
