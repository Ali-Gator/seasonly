// @vitest-environment jsdom
/**
 * A season page's "Save the palette image", tapped in jsdom, with PostHog mocked as loaded and
 * the observer fired by hand. Every case has its own season: `fileFor` keeps each file for the
 * module's life, so a shared one would arrive already fetched.
 *
 * @see openspec/specs/site-content/spec.md
 */
import type { SeasonSlug } from "@seasonly/analysis";
import posthog from "posthog-js";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { SavePalette } from "./save-palette";

vi.mock("posthog-js", () => ({ default: { __loaded: true, capture: vi.fn() } }));

class Observer {
  static all: Observer[] = [];
  observe = vi.fn();
  disconnect = vi.fn();
  constructor(readonly callback: (entries: { isIntersecting: boolean }[]) => void) {
    Observer.all.push(this);
  }
}

/** Every link click that reached the document: the page's own link, or `downloadFile`'s hidden one. */
let clicks: { own: boolean; href: string | null; name: string; prevented: boolean }[];
let root: Root;
let container: HTMLDivElement;
const fetchImage = vi.fn();

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // jsdom has neither, and a download would throw before the event.
  URL.createObjectURL = () => "blob:palette";
  URL.revokeObjectURL = () => {};
  document.addEventListener("click", (e) => {
    const a = e.target as HTMLAnchorElement;
    clicks.push({
      own: container.contains(a),
      href: a.getAttribute("href"),
      name: a.download,
      prevented: e.defaultPrevented,
    });
    // An unprevented link click would navigate, which jsdom does not implement.
    e.preventDefault();
  });
});

beforeEach(() => {
  clicks = [];
  Observer.all = [];
  fetchImage.mockImplementation(async () => ({ ok: true, blob: async () => new Blob(["png"]) }));
  vi.stubGlobal("fetch", fetchImage);
  vi.stubGlobal("IntersectionObserver", Observer);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  for (const key of ["share", "canShare"] as const)
    Object.defineProperty(navigator, key, { configurable: true, value: undefined });
});

const link = () => {
  const a = container.querySelector("a");
  if (!a) throw new Error("no save link");
  return a;
};
const settle = () => act(() => new Promise((r) => setTimeout(r, 0)));

async function render(slug: SeasonSlug) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<SavePalette slug={slug} />));
}

/** Tells the observers still connected where the link is, then lets a fetch settle. */
async function scroll(isIntersecting: boolean) {
  for (const o of Observer.all)
    if (o.observe.mock.calls.length && !o.disconnect.mock.calls.length)
      o.callback([{ isIntersecting }]);
  await settle();
}

/** A share sheet that takes files, and settles as `share` does. */
function shareSheet(share: (data: { files: File[] }) => Promise<void>) {
  const fn = vi.fn(share);
  Object.defineProperty(navigator, "share", { configurable: true, value: fn });
  Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
  return fn;
}

const own = () => clicks.filter((c) => c.own).map((c) => c.prevented);
/** The downloads that started: every link click nothing prevented. */
const downloads = () =>
  clicks.filter((c) => !c.prevented).map(({ href, name }) => ({ href, name }));
// The whole list each time, so a `palette_saved` fails it too.
const events = () => vi.mocked(posthog.capture).mock.calls;
const saved = (method: string) => ["season_palette_saved", { method }];

describe("the season page's save link", () => {
  /**
   * {@link openspec/specs/site-content/spec.md#scenario-saving-from-a-phone}
   * {@link openspec/specs/analytics/spec.md#scenario-saved-through-the-share-sheet}
   */
  it("hands the image to the share sheet, inside the tap", async () => {
    const share = shareSheet(async () => {});
    await render("true-summer");
    await scroll(true);
    link().click();
    // Before any await: iOS refuses a share that starts after the tap.
    expect(share).toHaveBeenCalledOnce();
    await settle();
    expect(share.mock.calls[0]?.[0].files.map((f) => f.name)).toEqual([
      "seasonly-true-summer-palette.png",
    ]);
    expect(own()).toEqual([true]);
    expect(downloads()).toEqual([]);
    expect(events()).toEqual([saved("share-sheet")]);
  });

  /**
   * {@link openspec/specs/site-content/spec.md#scenario-saving-where-files-cannot-be-shared}
   * {@link openspec/specs/analytics/spec.md#scenario-saved-by-download}
   */
  it("leaves the link's own download to run in a browser that cannot share files", async () => {
    await render("soft-autumn");
    await scroll(true);
    link().click();
    await settle();
    expect(own()).toEqual([false]);
    expect(downloads()).toEqual([
      { href: "/images/palette/soft-autumn", name: "seasonly-soft-autumn-palette.png" },
    ]);
    expect(events()).toEqual([saved("download")]);
  });

  /** {@link openspec/specs/site-content/spec.md#requirement-a-season-page-offers-its-palette-image-to-save} */
  it("downloads once when the browser refuses the share", async () => {
    const share = shareSheet(async () => {
      throw new DOMException("refused", "NotAllowedError");
    });
    await render("deep-winter");
    await scroll(true);
    link().click();
    await settle();
    expect(share).toHaveBeenCalledOnce();
    expect(downloads()).toEqual([
      { href: "blob:palette", name: "seasonly-deep-winter-palette.png" },
    ]);
    expect(events()).toEqual([saved("download")]);
  });

  /**
   * {@link openspec/specs/site-content/spec.md#scenario-tapping-before-the-image-is-ready}
   * {@link openspec/specs/analytics/spec.md#scenario-saved-by-download}
   */
  it.each([
    ["while the image is still loading", "light-spring", () => new Promise(() => {})],
    ["after its fetch failed", "true-spring", () => Promise.reject(new TypeError("offline"))],
  ] as const)("leaves the link's own download to run %s", async (_, slug, answer) => {
    const share = shareSheet(async () => {});
    fetchImage.mockImplementation(answer);
    await render(slug);
    await scroll(true);
    expect(fetchImage).toHaveBeenCalledOnce();
    link().click();
    await settle();
    expect(share).not.toHaveBeenCalled();
    expect(own()).toEqual([false]);
    expect(downloads()).toEqual([
      { href: `/images/palette/${slug}`, name: `seasonly-${slug}-palette.png` },
    ]);
    expect(events()).toEqual([saved("download")]);
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-a-tap-after-a-failed-fetch} */
  it("fetches again at the tap after a failed fetch, so the next tap shares", async () => {
    const share = shareSheet(async () => {});
    fetchImage.mockRejectedValueOnce(new TypeError("offline"));
    await render("deep-autumn");
    await scroll(true);
    link().click();
    await settle();
    expect(share).not.toHaveBeenCalled();
    link().click();
    await settle();
    expect(share).toHaveBeenCalledOnce();
    expect(own()).toEqual([false, true]);
    expect(events()).toEqual([saved("download"), saved("share-sheet")]);
  });

  /**
   * {@link openspec/specs/site-content/spec.md#scenario-closing-the-share-sheet}
   * {@link openspec/specs/analytics/spec.md#scenario-the-share-sheet-is-closed}
   */
  it("saves and sends nothing when the sheet is closed, and the next tap works", async () => {
    const share = shareSheet(async () => {});
    share.mockRejectedValueOnce(new DOMException("closed", "AbortError"));
    await render("bright-spring");
    await scroll(true);
    link().click();
    await settle();
    expect(share).toHaveBeenCalledOnce();
    expect(downloads()).toEqual([]);
    expect(events()).toEqual([]);
    link().click();
    await settle();
    expect(share).toHaveBeenCalledTimes(2);
    expect(downloads()).toEqual([]);
    expect(events()).toEqual([saved("share-sheet")]);
  });

  /**
   * {@link openspec/specs/site-content/spec.md#scenario-a-double-tap-on-the-save-link}
   * {@link openspec/specs/analytics/spec.md#requirement-a-palette-saved-from-a-season-page-has-its-own-event}
   */
  it("shares once and sends one event on a double tap", async () => {
    let close = () => {};
    const share = shareSheet(() => new Promise((r) => (close = r)));
    await render("soft-summer");
    await scroll(true);
    link().click();
    link().click();
    close();
    await settle();
    expect(share).toHaveBeenCalledOnce();
    expect(own()).toEqual([true, true]);
    expect(downloads()).toEqual([]);
    expect(events()).toEqual([saved("share-sheet")]);
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-a-share-that-never-reports-back} */
  it("shares again 2 seconds after a share that never settles", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000_000);
    onTestFinished(() => now.mockRestore());
    const share = shareSheet(() => new Promise(() => {}));
    await render("true-winter");
    await scroll(true);
    link().click();
    await settle();
    now.mockReturnValue(1_002_001);
    link().click();
    await settle();
    expect(share).toHaveBeenCalledTimes(2);
    expect(own()).toEqual([true, true]);
    expect(downloads()).toEqual([]);
    expect(events()).toEqual([]);
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-a-visit-that-never-reaches-the-link} */
  it("fetches the image once the link is near, not before", async () => {
    await render("light-summer");
    expect(Observer.all).toHaveLength(1);
    expect(Observer.all[0]?.observe).toHaveBeenCalledWith(link());
    // A real observer reports once on `observe`, wherever the link is.
    await scroll(false);
    expect(fetchImage).not.toHaveBeenCalled();
    await scroll(true);
    expect(fetchImage.mock.calls).toEqual([["/images/palette/light-summer"]]);
    expect(Observer.all[0]?.disconnect).toHaveBeenCalled();
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-a-visit-that-never-reaches-the-link} */
  it("stops watching when the page is left", async () => {
    await render("true-autumn");
    expect(Observer.all).toHaveLength(1);
    act(() => root.render(null));
    expect(Observer.all[0]?.disconnect).toHaveBeenCalled();
    expect(fetchImage).not.toHaveBeenCalled();
  });
});
