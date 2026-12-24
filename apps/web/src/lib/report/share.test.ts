import { describe, expect, it, onTestFinished, vi } from "vitest";

import { savePalette, shareGate, shareSeason } from "./share";

const story = new File([new Uint8Array([1])], "seasonly-soft-autumn-story.png", {
  type: "image/png",
});
const palette = new File([new Uint8Array([2])], "seasonly-soft-autumn-palette.png", {
  type: "image/png",
});
const abort = () => Promise.reject(new DOMException("closed", "AbortError"));

describe("shareSeason", () => {
  /** {@link openspec/specs/report-page/spec.md#scenario-a-phone-that-shares-files} */
  it("hands the story card to the share sheet with the text", async () => {
    const share = vi.fn(async () => {});
    const nav = { canShare: () => true, share };
    expect(await shareSeason({ nav, file: story, season: "Soft Autumn" })).toBe("shared");
    expect(share).toHaveBeenCalledWith({
      files: [story],
      text: "My color season: Soft Autumn. Find yours at seasonly.me",
    });
  });

  /** {@link openspec/specs/report-page/spec.md#scenario-a-desktop-browser} */
  it("opens the panel where files cannot be shared", async () => {
    expect(
      await shareSeason({
        nav: { canShare: () => false, share: vi.fn() },
        file: story,
        season: "Soft Autumn",
      }),
    ).toBe("panel");
    expect(await shareSeason({ nav: {}, file: story, season: "Soft Autumn" })).toBe("panel");
    expect(
      await shareSeason({
        nav: { canShare: () => true, share: vi.fn() },
        file: null,
        season: "Soft Autumn",
      }),
    ).toBe("panel");
  });

  /** {@link openspec/specs/report-page/spec.md#requirement-share-my-season-hands-over-the-share-cards} */
  it("changes nothing when the sheet is closed, and falls back to the panel on an error", async () => {
    expect(
      await shareSeason({
        nav: { canShare: () => true, share: abort },
        file: story,
        season: "Soft Autumn",
      }),
    ).toBe("idle");
    expect(
      await shareSeason({
        nav: {
          canShare: () => true,
          share: () => Promise.reject(new DOMException("", "NotAllowedError")),
        },
        file: story,
        season: "Soft Autumn",
      }),
    ).toBe("panel");
  });
});

describe("savePalette", () => {
  /** {@link openspec/specs/report-page/spec.md#scenario-saved} */
  it("downloads seasonly-<slug>-palette.png where files cannot be shared", async () => {
    const download = vi.fn();
    expect(await savePalette({ nav: {}, file: palette, slug: "soft-autumn", download })).toBe(
      "saved",
    );
    expect(download).toHaveBeenCalledWith(palette, "seasonly-soft-autumn-palette.png");
  });

  it("hands the palette to the share sheet where it can", async () => {
    const share = vi.fn(async () => {});
    const download = vi.fn();
    expect(
      await savePalette({
        nav: { canShare: () => true, share },
        file: palette,
        slug: "soft-autumn",
        download,
      }),
    ).toBe("saved");
    expect(share).toHaveBeenCalledWith({ files: [palette] });
    expect(download).not.toHaveBeenCalled();
  });

  /** {@link openspec/specs/report-page/spec.md#scenario-cancelled} */
  it("stays idle when the sheet is closed or the download fails", async () => {
    const download = vi.fn();
    expect(
      await savePalette({
        nav: { canShare: () => true, share: abort },
        file: palette,
        slug: "soft-autumn",
        download,
      }),
    ).toBe("idle");
    expect(download).not.toHaveBeenCalled();
    expect(
      await savePalette({
        nav: {},
        file: null,
        slug: "soft-autumn",
        download: () => {
          throw new Error("no file");
        },
      }),
    ).toBe("idle");
  });

  it("downloads when the share sheet fails for another reason", async () => {
    const download = vi.fn();
    expect(
      await savePalette({
        nav: { canShare: () => true, share: () => Promise.reject(new Error("blocked")) },
        file: palette,
        slug: "soft-autumn",
        download,
      }),
    ).toBe("saved");
    expect(download).toHaveBeenCalledOnce();
  });
});

describe("shareGate", () => {
  /** Sets the clock, in ms after the first tap. */
  function clock() {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    onTestFinished(() => now.mockRestore());
    return (ms: number) => void now.mockReturnValue(1_000_000 + ms);
  }
  const pending = () => new Promise<string>(() => {});

  /** {@link openspec/specs/site-content/spec.md#scenario-a-double-tap-on-the-save-link} */
  it("runs the share inside the tap, and ignores a second one within 2 seconds", async () => {
    const at = clock();
    const gate = shareGate();
    const first = vi.fn(pending);
    const second = vi.fn(async () => "second");
    void gate(first);
    // Before any await: iOS refuses a share that starts after the tap.
    expect(first).toHaveBeenCalledOnce();
    at(1_999);
    expect(await gate(second)).toBeUndefined();
    expect(second).not.toHaveBeenCalled();
    at(2_001);
    expect(await gate(second)).toBe("second");
  });

  /** {@link openspec/specs/site-content/spec.md#requirement-a-season-page-offers-its-palette-image-to-save} */
  it("takes the next share at once when the first one settled", async () => {
    clock();
    const gate = shareGate();
    expect(await gate(async () => "first")).toBe("first");
    await expect(gate(() => Promise.reject(new Error("refused")))).rejects.toThrow("refused");
    expect(await gate(async () => "third")).toBe("third");
  });

  /** {@link openspec/specs/site-content/spec.md#requirement-a-season-page-offers-its-palette-image-to-save} */
  it("keeps a newer share's lock when an older one settles late", async () => {
    const at = clock();
    const gate = shareGate();
    let settleFirst = (_: string) => {};
    const first = gate(() => new Promise<string>((r) => (settleFirst = r)));
    at(2_001);
    void gate(pending);
    settleFirst("late");
    expect(await first).toBe("late");
    const third = vi.fn(async () => "third");
    expect(await gate(third)).toBeUndefined();
    expect(third).not.toHaveBeenCalled();
  });
});
