/**
 * What names the extractor in the cache key. No browser: Chromium starts on the first photo only.
 *
 * @see openspec/specs/analysis-eval/spec.md
 */
import fs from "node:fs";

import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

describe("EXTRACTOR_VERSION", () => {
  /** {@link openspec/specs/analysis-eval/spec.md#scenario-the-rules-for-searching-in-parts-change} */
  it("changes with the app's rules for searching in parts", async () => {
    const { EXTRACTOR_VERSION: before } = await import("./extract.ts");
    vi.resetModules();
    const read = fs.readFileSync;
    vi.spyOn(fs, "readFileSync").mockImplementation(((file: string, options: "utf8") =>
      String(file).endsWith("capture/faces.ts")
        ? `${read(file, options)}// edited`
        : read(file, options)) as typeof fs.readFileSync);
    const { EXTRACTOR_VERSION: after } = await import("./extract.ts");
    expect(after).not.toBe(before);
  });
});
