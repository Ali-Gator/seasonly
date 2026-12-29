/**
 * Both face routes with a storage download that never finishes. `AbortSignal.timeout` hands out a
 * controlled signal, because fake timers do not drive the real one.
 *
 * @see openspec/specs/draping-preview/spec.md
 */
import * as Sentry from "@sentry/nextjs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GET as getMask } from "@/app/api/face/[id]/mask/route";
import { GET as getCrop } from "@/app/api/face/[id]/route";

type Result = { data: null; error: unknown };
type Download = (
  path: string,
  options?: object,
  parameters?: { signal?: AbortSignal },
) => Promise<Result>;

const { download } = vi.hoisted(() => ({ download: vi.fn<Download>() }));

vi.mock("@sentry/nextjs", () => ({
  init: vi.fn(),
  createTransport: vi.fn(),
  captureException: vi.fn(),
  flush: vi.fn(async () => true),
}));
vi.mock("@/lib/supabase", () => ({
  supabase: () => ({ storage: { from: () => ({ download }) } }),
}));

const ID = "AbCdEfGhIjKlMnOpQrSt_-";
const TIMEOUT = new DOMException("The operation was aborted due to timeout", "TimeoutError");

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

/** Requests `GET`, checks the signal its download got, aborts it, and expects `error` thrown. */
async function expectTimeout(
  GET: typeof getCrop,
  path: string,
  error: unknown,
  onAbort: () => Promise<Result>,
) {
  const controller = new AbortController();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
  download.mockImplementation(
    (_path, _options, parameters) =>
      new Promise((resolve) => {
        parameters?.signal?.addEventListener("abort", () => resolve(onAbort()));
      }),
  );

  const pending = GET(new Request("http://localhost/api/face"), {
    params: Promise.resolve({ id: ID }),
  });
  await vi.waitFor(() => expect(download).toHaveBeenCalledTimes(1));
  const [calledPath, , parameters] = download.mock.calls[0] ?? [];
  expect(calledPath).toBe(path);
  // Before anything awaits the route: without a signal the download never settles.
  expect(parameters?.signal, "no timeout signal reached download()").toBe(controller.signal);
  expect(timeout).toHaveBeenCalledExactlyOnceWith(4000);
  expect(Sentry.captureException).not.toHaveBeenCalled();

  controller.abort(TIMEOUT);
  await expect(pending).rejects.toBe(error);
  expect(Sentry.captureException).toHaveBeenCalledExactlyOnceWith(error);
}

describe("a face download that hangs", () => {
  // The client gives back an abort before the response as an error.
  /** {@link openspec/specs/draping-preview/spec.md#scenario-the-crop-download-hangs} */
  it("is cancelled after 4 s, and the face route fails and reports it", async () => {
    const error = new Error(TIMEOUT.message, { cause: TIMEOUT });
    await expectTimeout(getCrop, `${ID}.jpg`, error, async () => ({ data: null, error }));
  });

  // It throws an abort halfway through the body.
  /** {@link openspec/specs/draping-preview/spec.md#scenario-the-outline-download-hangs} */
  it("is cancelled after 4 s, and the outline route fails and reports it", async () => {
    await expectTimeout(getMask, `${ID}.mask.png`, TIMEOUT, () => Promise.reject(TIMEOUT));
  });
});
