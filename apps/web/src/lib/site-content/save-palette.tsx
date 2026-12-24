"use client";

import type { SeasonSlug } from "@seasonly/analysis";
import { type MouseEvent, useCallback, useEffect, useRef } from "react";

import { track } from "@/lib/analytics";
import { paletteFile, paletteUrl } from "@/lib/palette-image/file";
import { downloadFile, fileFor, savePalette } from "@/lib/report/share";

/**
 * A season page's save link: a plain download link in the server HTML, which hands the image to
 * the share sheet where the browser takes files. The image is fetched when the link comes near
 * the viewport, so a visit that never scrolls there does not pay for it.
 *
 * {@link openspec/specs/site-content/spec.md#requirement-a-season-page-offers-its-palette-image-to-save}
 * {@link openspec/specs/analytics/spec.md#requirement-a-palette-saved-from-a-season-page-has-its-own-event}
 */
export function SavePalette({ slug }: { slug: SeasonSlug }) {
  const link = useRef<HTMLAnchorElement>(null);
  const file = useRef<File>(null);
  const sharing = useRef(false);
  const url = paletteUrl(slug);
  const name = paletteFile(slug);

  const load = useCallback(
    () =>
      void fileFor(url, name).then((f) => {
        file.current = f;
      }),
    [url, name],
  );
  useEffect(() => {
    if (!link.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        // The first report comes at once, wherever the link is.
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        load();
      },
      { rootMargin: "200px" },
    );
    observer.observe(link.current);
    return () => observer.disconnect();
  }, [load]);

  const onClick = async (e: MouseEvent) => {
    // A second share would be refused while the sheet is open, and then download.
    if (sharing.current) return e.preventDefault();
    // Not ready, or files cannot be shared: the link's own download runs, since some in-app
    // browsers ignore the `blob:` one. A failed fetch is tried again, for the next tap.
    if (!file.current || !navigator.canShare?.({ files: [file.current] })) {
      load();
      return track("season_palette_saved", { method: "download" });
    }
    e.preventDefault();
    sharing.current = true;
    let downloaded = false;
    try {
      // No await before this: iOS refuses a share that starts after the tap.
      const outcome = await savePalette({
        nav: navigator,
        file: file.current,
        slug,
        download: (f, n) => {
          downloaded = true;
          downloadFile(f, n, url);
        },
      });
      if (outcome === "idle") return;
      track("season_palette_saved", { method: downloaded ? "download" : "share-sheet" });
    } finally {
      sharing.current = false;
    }
  };

  return (
    <a
      ref={link}
      href={url}
      download={name}
      onClick={onClick}
      className="label sn-navlink self-start"
    >
      Save the palette image
    </a>
  );
}
