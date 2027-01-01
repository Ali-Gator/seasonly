/**
 * The six core pages, rendered to static markup without the site header and footer, against the
 * analysis core and the approved site content.
 *
 * @see openspec/specs/site-content/spec.md
 */
import fs from "node:fs";
import path from "node:path";

import {
  AGREEMENT_COPY,
  PALETTES,
  RETAKE_TIPS,
  SEASON_COPY,
  SEASON_SLUGS,
  type SeasonSlug,
  type Swatch,
} from "@seasonly/analysis";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import GptAlternative from "@/app/(site)/color-analysis-gpt-alternative/page";
import HowItWorks from "@/app/(site)/how-it-works/page";
import Landing from "@/app/(site)/page";
import SampleReport from "@/app/(site)/sample-report/page";
import Season from "@/app/(site)/seasons/[season]/page";
import Seasons from "@/app/(site)/seasons/page";
import { seasonName } from "@/lib/site/routes";

import { SAMPLE_FACE, TIP_PHOTOS } from "./images";
import { FAMOUS_NOTE, SEASON_CONTENT } from "./seasons";

/** The page's visible text: scripts and tags dropped, entities decoded, whitespace collapsed and no space before punctuation. */
const text = (html: string) =>
  html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .replace(/ ([,.;:])/g, "$1");

const words = (html: string) =>
  text(html)
    .split(" ")
    .filter((w) => /[\p{L}\p{N}]/u.test(w));

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The swatches of the grid labeled `label`, as the page shows them. */
function grid(html: string, label: string): Swatch[] {
  const list = new RegExp(`<ul[^>]*aria-label="${escape(label)}"[^>]*>(.*?)</ul>`).exec(html)?.[1];
  if (list === undefined) throw new Error(`No swatch grid labeled "${label}"`);
  return [...list.matchAll(/sn-swatch__name">([^<]*)<.*?sn-swatch__hex">([^<]*)</g)].map(
    ([, name, hex]) => ({ name: text(name ?? "").trim(), hex: hex ?? "" }),
  );
}

/** The chips of the strip labeled `label`: each one's hidden name and its fill. */
function strip(html: string, label: string): Swatch[] {
  const list = new RegExp(`<ul[^>]*aria-label="${escape(label)}"[^>]*>(.*?)</ul>`).exec(html)?.[1];
  if (list === undefined) throw new Error(`No swatch strip labeled "${label}"`);
  return [
    ...list.matchAll(
      /style="background:([^"]*)"[^>]*><\/span><span class="sn-visually-hidden">([^<]*)</g,
    ),
  ].map(([, hex, name]) => ({ name: text(name ?? "").trim(), hex: hex ?? "" }));
}

const imgs = (html: string) =>
  [...html.matchAll(/<img ([^>]*)>/g)].map(([, attrs]) => ({
    src: /src="([^"]*)"/.exec(attrs ?? "")?.[1],
    alt: /alt="([^"]*)"/.exec(attrs ?? "")?.[1],
  }));

/** Each `figure`: its markup and its `figcaption`'s visible text ("" when it has none). */
const figures = (html: string) =>
  [...html.matchAll(/<figure[^>]*>(.*?)<\/figure>/g)].map(([, inner = ""]) => ({
    inner,
    caption: text(/<figcaption[^>]*>(.*?)<\/figcaption>/.exec(inner)?.[1] ?? "").trim(),
  }));

/** The page with every `alt=""` image inside a captioned `figure` removed: its caption names it. */
const uncaptioned = (html: string) =>
  html.replace(/<figure[^>]*>(.*?)<\/figure>/g, (fig: string) =>
    figures(fig)[0]?.caption ? fig.replace(/<img [^>]*alt=""[^>]*>/g, "") : fig,
  );

const html = (el: ReactElement) => renderToStaticMarkup(el);
const seasonPage = async (season: SeasonSlug) =>
  html(await Season({ params: Promise.resolve({ season }) }));

const PAGES: [string, () => Promise<string>][] = [
  ["/", async () => html(<Landing />)],
  ["/seasons", async () => html(<Seasons />)],
  ...SEASON_SLUGS.map((s): [string, () => Promise<string>] => [
    `/seasons/${s}`,
    () => seasonPage(s),
  ]),
  ["/how-it-works", async () => html(<HowItWorks />)],
  ["/sample-report", async () => html(<SampleReport />)],
  ["/color-analysis-gpt-alternative", async () => html(<GptAlternative />)],
];

describe("every core page", () => {
  /** {@link openspec/specs/site-content/spec.md#scenario-no-placeholder-on-a-core-page} */
  it.each(PAGES)("%s has no placeholder and no empty photo slot", async (_, render) => {
    const out = await render();
    expect(text(out)).not.toMatch(/\[[A-Z][A-Z0-9 :'’,.-]+\]/);
    expect(text(out)).not.toMatch(/[{}]/);
    expect(out).not.toContain("sn-slot__label");
    for (const img of imgs(uncaptioned(out))) expect(img.alt, img.src).toBeTruthy();
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-a-core-page-clears-the-word-floor} */
  it.each(PAGES)("%s holds at least 250 words", async (_, render) => {
    expect(words(await render()).length).toBeGreaterThanOrEqual(250);
  });

  const NOTE_PAGES = PAGES.filter(([p]) =>
    ["/", "/how-it-works", "/color-analysis-gpt-alternative"].includes(p),
  );

  /** {@link openspec/specs/site-content/spec.md#scenario-the-24-hour-notes} */
  it("checks the 24-hour note on all three pages", () => {
    expect(NOTE_PAGES).toHaveLength(3);
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-24-hour-notes} */
  it.each(NOTE_PAGES)("%s says it keeps the report, not the photo", async (_, render) => {
    const out = text(await render());
    expect(out).toContain("We keep your report, not your photo.");
    expect(out).not.toContain("We keep your result");
  });
});

describe("/", () => {
  const out = html(<Landing />);
  const pool = [...PALETTES["soft-autumn"].best, ...PALETTES["soft-autumn"].neutrals];

  /** {@link openspec/specs/site-content/spec.md#requirement-the-landing-shows-a-sample-result-and-how-the-photo-is-handled} */
  it("has the hero, the three steps, the light tip and the deletion note", () => {
    expect(out).toMatch(/<a [^>]*href="\/analyze\?start=camera"[^>]*>.*?Take a selfie<\/a>/);
    expect(out).toMatch(/<a [^>]*href="\/analyze"[^>]*>.*?Upload a photo<\/a>/);
    expect(out).not.toMatch(/>Find my colors</);
    expect(text(out)).toContain("Free while we are in early access. No account needed.");
    for (const step of ["Take a selfie in daylight", "Answer four questions", "Get your colors"])
      expect(text(out)).toContain(step);
    expect(imgs(out)).toEqual([TIP_PHOTOS.light.good, TIP_PHOTOS.light.bad]);
    expect(text(out)).toContain("Your photo is deleted within 24 hours");
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-heros-actions} */
  it("sends the hero's Take a selfie to the camera and its Upload a photo to the guide", () => {
    const link = (name: string) =>
      new RegExp(`<a [^>]*href="([^"]*)"[^>]*>(?:(?!</a>).)*${name}</a>`).exec(out)?.[1];
    expect(link("Take a selfie")).toBe("/analyze?start=camera");
    expect(link("Upload a photo")).toBe("/analyze");
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-sample-result} */
  it("shows the board's 12 Soft Autumn colors, each one of the 30", () => {
    expect(text(out)).toContain("This is a Soft Autumn");
    const sample = grid(out, "A sample Soft Autumn palette");
    expect(sample.map((s) => s.name)).toEqual([
      "Soft Coral",
      "Terracotta",
      "Rust",
      "Dusty Rose",
      "Rosewood",
      "Honey",
      "Camel",
      "Khaki",
      "Olive",
      "Sage",
      "Deep Teal",
      "Mushroom",
    ]);
    for (const s of sample) expect(pool).toContainEqual(s);
    expect(out).toContain('href="/sample-report"');
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-every-season-linked} */
  it("links all 12 seasons, each with its first four highlights", () => {
    for (const slug of SEASON_SLUGS) {
      expect(out).toContain(`href="/seasons/${slug}"`);
      expect(strip(out, `${seasonName(slug)} colors`)).toEqual(
        PALETTES[slug].highlights.slice(0, 4),
      );
    }
  });
});

/** The JSON of each `application/ld+json` script in the page. */
const jsonLd = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
    ([, json = ""]) => JSON.parse(json) as Record<string, unknown>,
  );

describe("the site name in structured data", () => {
  /** {@link openspec/specs/site-structure/spec.md#scenario-the-home-page} */
  it("/ holds exactly one WebSite block", () => {
    expect(jsonLd(html(<Landing />))).toEqual([
      {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Seasonly",
        url: "https://seasonly.me",
      },
    ]);
  });

  /** {@link openspec/specs/site-structure/spec.md#scenario-another-page} */
  it("/seasons/soft-autumn holds none", async () => {
    expect(jsonLd(await seasonPage("soft-autumn")).filter((j) => j["@type"] === "WebSite")).toEqual(
      [],
    );
  });
});

describe("/seasons/<slug>", () => {
  /** {@link openspec/specs/site-content/spec.md#scenario-the-palette-matches-the-report} */
  it.each(SEASON_SLUGS)("%s shows its shared palette and copy, in order", async (slug) => {
    const out = await seasonPage(slug);
    const palette = PALETTES[slug];
    const name = seasonName(slug);
    expect(grid(out, `The ${name} palette`)).toEqual(palette.best);
    expect(grid(out, "Colors to avoid")).toEqual(palette.avoid);
    expect(grid(out, "Best neutrals")).toEqual(palette.neutrals);
    expect(grid(out, "Best metals")).toEqual(palette.metals);
    expect(grid(out, "Metals to go easy on")).toEqual(palette.metalsAvoid);
    const copy = SEASON_COPY[slug];
    for (const line of [copy.tagline, copy.summary, copy.undertone, copy.chroma, copy.contrast])
      expect(text(out)).toContain(line);
    expect(out.match(/<h1/g)).toHaveLength(1);
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-each-season-has-its-own-description} */
  it("gives each season its own description of at least 120 words", async () => {
    const abouts = SEASON_SLUGS.map((s) => SEASON_CONTENT[s].about.join(" "));
    for (const [i, about] of abouts.entries())
      expect(about.split(/\s+/).length, SEASON_SLUGS[i]).toBeGreaterThanOrEqual(120);
    expect(new Set(abouts).size).toBe(12);
    for (const slug of SEASON_SLUGS) {
      const page = text(await seasonPage(slug));
      for (const p of SEASON_CONTENT[slug].about) expect(page).toContain(p);
    }
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-neighbouring-seasons} */
  it.each(SEASON_SLUGS)("%s links three neighbours with a line and four colors", async (slug) => {
    const out = await seasonPage(slug);
    const { neighbours } = SEASON_CONTENT[slug];
    expect(new Set(neighbours.map((n) => n.slug)).size).toBe(3);
    for (const n of neighbours) {
      expect(n.slug).not.toBe(slug);
      expect(out).toContain(`href="/seasons/${n.slug}"`);
      expect(text(out)).toContain(n.why);
      expect(grid(out, `${seasonName(n.slug)} colors`)).toEqual(
        PALETTES[n.slug].highlights.slice(0, 4),
      );
    }
    const cta = new RegExp(
      `<a [^>]*href="/analyze"[^>]*>.*?Find out if you're a ${seasonName(slug)}</a>`,
      "g",
    );
    expect(out.replace(/&#x27;/g, "'").match(cta)).toHaveLength(2);
  });

  /**
   * {@link openspec/specs/site-content/spec.md#scenario-a-credited-photo}
   * {@link openspec/specs/site-content/spec.md#scenario-the-name-is-read-once}
   */
  it.each(SEASON_SLUGS)("%s credits three famous people's photos and sources", async (slug) => {
    const out = await seasonPage(slug);
    const { famous } = SEASON_CONTENT[slug];
    expect(famous).toHaveLength(3);
    // The page links the studio once, under all three: every figure must share that source.
    expect(new Set(famous.map((f) => f.source.url)).size).toBe(1);
    for (const f of famous) {
      expect(f.image).toMatch(new RegExp(`^/images/famous/${slug}/[a-z-]+\\.webp$`));
      expect(imgs(out)).toContainEqual({ src: f.image, alt: "" });
      expect(figures(out).find((g) => g.inner.includes(`src="${f.image}"`))?.caption).toContain(
        f.name,
      );
      expect(text(out)).toContain(f.name);
      expect(f.credit.commonsUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
      expect(f.credit.license).toMatch(/^CC (0|BY|BY-SA) [\d.]+$|^CC0/);
      expect(out).toContain(`href="${f.credit.commonsUrl.replace(/&/g, "&amp;")}"`);
      expect(out).toContain(`href="${f.credit.licenseUrl}"`);
      expect(text(out)).toContain(`${f.credit.author}, ${f.credit.license}, cropped`);
      expect(out).toContain(`href="${f.source.url}"`);
    }
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-no-endorsement-implied} */
  it("says the famous people are readings of public photos and endorse nothing", async () => {
    const page = text(await seasonPage("soft-autumn"));
    expect(page).toContain(`${FAMOUS_NOTE.before}${FAMOUS_NOTE.studio}${FAMOUS_NOTE.after}`);
    expect(page).toContain("No one shown here endorses Seasonly.");
  });

  /**
   * {@link openspec/specs/site-content/spec.md#scenario-makeup-and-hair-match-the-report}
   * {@link openspec/specs/site-content/spec.md#scenario-every-season-shows-its-makeup-and-hair}
   */
  it.each(SEASON_SLUGS)("%s shows the report's makeup and hair colors", async (slug) => {
    const out = await seasonPage(slug);
    const palette = PALETTES[slug];
    expect(grid(out, "Lip colors")).toEqual(palette.lips);
    expect(grid(out, "Blush colors")).toEqual(palette.blush);
    expect(grid(out, "Eye colors")).toEqual(palette.eyes);
    expect(grid(out, "Hair colors")).toEqual(palette.hair);
    expect(text(out)).toContain(SEASON_COPY[slug].makeupIntro);
    // The hair tip opens the Hair group: after the eye colors, just before the hair colors.
    const tip = out.replace(/&#x27;/g, "'").indexOf(SEASON_COPY[slug].hairTip);
    expect(tip).toBeGreaterThan(out.indexOf('aria-label="Eye colors"'));
    expect(tip).toBeLessThan(out.indexOf('aria-label="Hair colors"'));
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-outfits-use-only-the-seasons-own-colors} */
  it.each(SEASON_SLUGS)("%s suggests three outfits from its own palette", async (slug) => {
    const out = await seasonPage(slug);
    const palette = PALETTES[slug];
    const tops = ["Everyday", "Work", "Evening"].map((title) => {
      const colors = grid(out, `${title} outfit`);
      expect(colors).toHaveLength(3);
      const [top, bottom, metal] = colors;
      expect(palette.best).toContainEqual(top);
      expect(palette.neutrals).toContainEqual(bottom);
      expect(palette.metals).toContainEqual(metal);
      for (const c of colors) expect(palette.avoid.map((a) => a.hex)).not.toContain(c.hex);
      return top?.name;
    });
    expect(new Set(tops).size).toBe(3);
    const at = (title: string) => out.indexOf(`aria-label="${title} outfit"`);
    expect(at("Everyday")).toBeLessThan(at("Work"));
    expect(at("Work")).toBeLessThan(at("Evening"));
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-an-outfit-reads-as-a-sentence} */
  it("reads each outfit as one sentence, with a or an", async () => {
    const out = await seasonPage("soft-autumn");
    expect(grid(out, "Everyday outfit").map((s) => s.name)).toEqual([
      "Sage",
      "Oatmeal",
      "Brushed Gold",
    ]);
    expect(text(out)).toContain("A sage top with oatmeal trousers and brushed gold jewelry.");
    expect(text(out)).toContain(
      "A soft coral blouse under a cocoa jacket, with rose gold jewelry.",
    );
    expect(text(out)).toContain(
      "A deep teal dress with espresso shoes and bag, and bronze jewelry.",
    );
    expect(text(await seasonPage("deep-winter"))).toContain(
      "An emerald top with charcoal trousers and silver jewelry.",
    );
    expect(text(await seasonPage("bright-spring"))).toContain(
      "A bright coral blouse under an ink navy jacket, with polished gold jewelry.",
    );
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-new-sections-sit-before-the-famous-people} */
  it.each(SEASON_SLUGS)("%s puts makeup and outfits between metals and famous", async (slug) => {
    const page = text(await seasonPage(slug));
    const at = (s: string) => page.indexOf(s);
    expect(at("Best metals")).toBeGreaterThan(-1);
    expect(at("Makeup and hair")).toBeGreaterThan(at("Best metals"));
    expect(at("Outfit ideas")).toBeGreaterThan(at("Makeup and hair"));
    expect(at(`Famous ${seasonName(slug)}s`)).toBeGreaterThan(at("Outfit ideas"));
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-extra-names} */
  it.each(SEASON_SLUGS)("%s names three to six more people before the note", async (slug) => {
    const { alsoTyped, famous } = SEASON_CONTENT[slug];
    expect(alsoTyped.length).toBeGreaterThanOrEqual(3);
    expect(alsoTyped.length).toBeLessThanOrEqual(6);
    expect(new Set(alsoTyped).size).toBe(alsoTyped.length);
    for (const n of alsoTyped) expect(famous.map((f) => f.name)).not.toContain(n);
    const page = text(await seasonPage(slug));
    const line = `The same studio also types ${alsoTyped.slice(0, -1).join(", ")} and ${alsoTyped.at(-1)} as ${seasonName(slug)}s.`;
    expect(page).toContain(line);
    expect(page.indexOf(FAMOUS_NOTE.before)).toBeGreaterThan(page.indexOf(line));
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-extra-names-on-soft-autumn} */
  it("names Soft Autumn's extra people", async () => {
    expect(text(await seasonPage("soft-autumn"))).toContain(
      "The same studio also types Angelina Jolie, Gigi Hadid, Hailey Bieber, Kate Moss, Gisele Bündchen and Jessica Biel as Soft Autumns.",
    );
    expect(text(await seasonPage("true-summer"))).toContain(
      "The same studio also types Barbara Palvin, Joey King and Emily DiDonato as True Summers.",
    );
  });
});

describe("/seasons/<slug> palette image", () => {
  /** The `<img>` of the season's palette image, as its attributes. */
  const paletteImg = (html: string, slug: SeasonSlug) => {
    const tag = new RegExp(`<img [^>]*src="/images/palette/${slug}"[^>]*>`).exec(html)?.[0];
    if (!tag) throw new Error(`No palette image for ${slug}`);
    return Object.fromEntries(
      [...tag.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
    );
  };
  const saveLink = (html: string) => /<a [^>]*>Save the palette image<\/a>/.exec(html)?.[0] ?? "";

  /** {@link openspec/specs/site-content/spec.md#scenario-true-summers-palette-image} */
  it("shows True Summer's palette image, sized and lazy, after the outfits", async () => {
    const out = await seasonPage("true-summer");
    expect(out.match(/<img [^>]*src="\/images\/palette\//g)).toHaveLength(1);
    expect(paletteImg(out, "true-summer")).toMatchObject({
      alt: "True Summer color palette: 24 colors and 6 neutrals, each with its name and hex code",
      width: "1080",
      height: "1920",
      loading: "lazy",
    });
    const at = out.indexOf('src="/images/palette/true-summer"');
    expect(out.indexOf("Outfit ideas")).toBeLessThan(at);
    expect(at).toBeLessThan(out.indexOf("Famous True Summers"));
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-save-link} */
  it("offers True Summer's palette image to save under the report's file name", async () => {
    const link = saveLink(await seasonPage("true-summer"));
    expect(link).toContain('href="/images/palette/true-summer"');
    expect(link).toContain('download="seasonly-true-summer-palette.png"');
  });

  /**
   * {@link openspec/specs/site-content/spec.md#scenario-every-seasons-palette-image}
   * {@link openspec/specs/site-content/spec.md#scenario-every-seasons-save-link}
   */
  it.each(SEASON_SLUGS)("%s shows and saves its own palette image", async (slug) => {
    const out = await seasonPage(slug);
    expect(paletteImg(out, slug).alt).toMatch(new RegExp(`^${seasonName(slug)} color palette: `));
    expect(saveLink(out)).toContain(`href="/images/palette/${slug}"`);
    expect(saveLink(out)).toContain(`download="seasonly-${slug}-palette.png"`);
  });
});

describe("/seasons/<slug> under its searched names", () => {
  const h1 = (html: string) => text(/<h1[^>]*>(.*?)<\/h1>/.exec(html)?.[1] ?? "").trim();
  /** The "Questions about <Season>" section's markup. */
  const faq = (html: string) => {
    const section = /<section[^>]*aria-labelledby="faq-title"[^>]*>(.*?)<\/section>/.exec(
      html,
    )?.[1];
    if (section === undefined) throw new Error("No questions section");
    return section;
  };
  const questions = (section: string) =>
    [...section.matchAll(/<summary[^>]*>(.*?)<\/summary>/g)].map(([, q]) => text(q ?? "").trim());
  const firstOpen = (section: string) => /<details[^>]*>/.exec(section)?.[0].includes(" open=");
  const ask = (name: string) => [
    `What colors should a ${name} avoid?`,
    `Can a ${name} wear black?`,
    `Which yellow suits a ${name}?`,
    `What hair color suits a ${name}?`,
    `What makeup suits a ${name}?`,
    `Which metals suit a ${name}?`,
    `How do I find out if I'm a ${name}?`,
  ];

  /** {@link openspec/specs/site-content/spec.md#scenario-a-page-with-a-second-name} */
  it("names the second name in the h1 and before the summary", async () => {
    const out = await seasonPage("deep-autumn");
    expect(h1(out)).toBe("Deep (Dark) Autumn");
    expect(text(out)).toContain(`Also called Dark Autumn. ${SEASON_COPY["deep-autumn"].summary}`);
    expect(text(out)).toContain("Find out if you're a Deep Autumn");
    expect(text(out)).toContain("The Deep Autumn palette");
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-a-page-without-one} */
  it("keeps one name on a page without a second one", async () => {
    const out = await seasonPage("soft-autumn");
    expect(h1(out)).toBe("Soft Autumn");
    expect(text(out)).not.toContain("Also called");
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-questions-on-a-page-with-a-second-name} */
  it("asks eight questions on a page with a second name, between the neighbours and Is this you?", async () => {
    const out = await seasonPage("deep-autumn");
    const section = faq(out);
    expect(text(section)).toContain("Questions about Deep Autumn");
    expect(questions(section)).toEqual([
      "Is Deep Autumn the same as Dark Autumn?",
      ...ask("Deep Autumn"),
    ]);
    expect(firstOpen(section)).toBe(true);
    expect(section.match(/<details[^>]*open=/g)).toHaveLength(1);
    const at = out.indexOf('aria-labelledby="faq-title"');
    expect(out.indexOf("Neighbouring seasons")).toBeLessThan(at);
    expect(at).toBeLessThan(out.indexOf("Is this you?"));
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-questions-on-a-page-without-one} */
  it("asks seven questions on a page without one, the avoid question open", async () => {
    const section = faq(await seasonPage("soft-autumn"));
    expect(questions(section)).toEqual(ask("Soft Autumn"));
    expect(firstOpen(section)).toBe(true);
  });

  /** Each question with its own answer's visible text. */
  const answers = (section: string) =>
    new Map(
      [...section.matchAll(/<summary[^>]*>(.*?)<\/summary>(.*?)<\/details>/g)].map(([, q, a]) => [
        text(q ?? "").trim(),
        text(a ?? "").trim(),
      ]),
    );

  /** {@link openspec/specs/site-content/spec.md#scenario-answers-match-the-shared-copy} */
  it.each(SEASON_SLUGS)("%s answers from the shared copy and palettes", async (slug) => {
    const section = faq(await seasonPage(slug));
    const name = seasonName(slug);
    const [avoid, black, yellow, hair, makeup, metals, findOut] = ask(name).map((q) =>
      answers(section).get(q),
    );
    const copy = SEASON_COPY[slug];
    const palette = PALETTES[slug];
    const lower = (s: { name: string }) => s.name.toLowerCase();
    const [a, b, c] = palette.avoid.map(lower);
    expect(avoid?.toLowerCase()).toMatch(new RegExp(`^${escape(`${a}, ${b} and ${c}.`)}`));
    expect(avoid).toContain("keep them away from the face");
    expect(hair).toBe(copy.hairTip);
    expect(makeup).toBe(copy.makeupIntro);
    expect(metals).toMatch(new RegExp(`^${escape(copy.metalsIntro)} Wear `));
    const [wear = "", easy = ""] = (metals ?? "")
      .slice(copy.metalsIntro.length)
      .split(" Go easy on ");
    for (const metal of palette.metals.map(lower)) expect(wear).toContain(metal);
    for (const metal of palette.metalsAvoid.map(lower)) expect(easy).toContain(metal);
    expect(black).toMatch(/^(Yes|Not near the face)\./);
    expect(yellow).toMatch(/\b(palette|avoid)\.$/);
    expect(findOut).toContain("one daylight selfie and answer four quick questions");
    expect(section).toMatch(
      /<details[^>]*>(?:(?!<\/details>).)*href="\/analyze"(?:(?!<\/details>).)*<\/details>\s*<\/div>\s*$/,
    );
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-questions-on-a-page-with-a-second-name} */
  it("says a second name is the same season with the same palette", async () => {
    const section = faq(await seasonPage("bright-winter"));
    expect(answers(section).get("Is Bright Winter the same as Clear Winter?")).toBe(
      "Yes. Clear Winter and Bright Winter are two names for the same season, with the same palette.",
    );
  });

  /** The answer to `question` on the season page of `slug`. */
  const answerOn = async (slug: SeasonSlug, question: string) =>
    answers(faq(await seasonPage(slug))).get(question);

  /** {@link openspec/specs/site-content/spec.md#scenario-black-for-a-winter} */
  it("says yes to black for a Winter", async () => {
    expect(await answerOn("true-winter", "Can a True Winter wear black?")).toBe(
      "Yes. Black is one of the True Winter neutrals, so it works near the face too.",
    );
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-black-for-another-season} */
  it("swaps black for the darkest neutral on another season", async () => {
    expect(await answerOn("true-summer", "Can a True Summer wear black?")).toBe(
      "Not near the face. Black is not in the True Summer palette. Navy, its darkest neutral, does the same job. Black trousers, shoes and bags are fine.",
    );
  });

  /** The darkest of each season's 6 neutrals, read off the palettes (design.md decision 6). */
  const DARKEST: Partial<Record<SeasonSlug, string>> = {
    "light-spring": "Soft Navy",
    "true-spring": "Warm Navy",
    "bright-spring": "Ink Navy",
    "light-summer": "Soft Navy",
    "true-summer": "Navy",
    "soft-summer": "Grey Navy",
    "soft-autumn": "Espresso",
    "true-autumn": "Dark Chocolate",
    "deep-autumn": "Espresso",
  };

  /** {@link openspec/specs/site-content/spec.md#scenario-black-on-every-page} */
  it.each(SEASON_SLUGS)(
    "%s says yes to black exactly when its neutrals hold Black",
    async (slug) => {
      const name = seasonName(slug);
      const black = await answerOn(slug, `Can a ${name} wear black?`);
      const neutrals = PALETTES[slug].neutrals;
      const darkest = DARKEST[slug];
      expect(neutrals.some((n) => n.name === "Black")).toBe(!darkest);
      if (darkest) {
        expect(neutrals.map((n) => n.name)).toContain(darkest);
        expect(black).toContain(`${darkest}, its darkest neutral`);
      } else {
        expect(black).toMatch(/^Yes\. /);
      }
    },
  );

  /** {@link openspec/specs/site-content/spec.md#scenario-yellows-for-deep-autumn} */
  it("names Deep Autumn's yellows and the one to skip", async () => {
    expect(await answerOn("deep-autumn", "Which yellow suits a Deep Autumn?")).toBe(
      "Saffron, mustard and antique gold. They are the yellows in the Deep Autumn palette. Skip baby yellow, one of the Deep Autumn colors to avoid.",
    );
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-a-season-with-one-yellow} */
  it("names a season's only yellow", async () => {
    expect(await answerOn("true-summer", "Which yellow suits a True Summer?")).toBe(
      "Light lemon. It is the only yellow in the True Summer palette. Skip golden yellow, one of the True Summer colors to avoid.",
    );
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-a-season-without-a-yellow} */
  it("says when a palette has no yellow", async () => {
    expect(await answerOn("soft-summer", "Which yellow suits a Soft Summer?")).toBe(
      "None near the face. The Soft Summer palette has no yellow. Skip bright yellow, one of the Soft Summer colors to avoid.",
    );
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-every-yellow-is-the-seasons-own} */
  it.each(SEASON_SLUGS)("%s picks its yellows from its own palette", (slug) => {
    const { wear, avoid } = SEASON_CONTENT[slug].yellows;
    const names = (list: readonly Swatch[]) => list.map((c) => c.name);
    for (const name of wear) expect(names(PALETTES[slug].best)).toContain(name);
    if (avoid) expect(names(PALETTES[slug].avoid)).toContain(avoid);
  });
});

describe("/how-it-works", () => {
  const out = html(<HowItWorks />);

  /** {@link openspec/specs/site-content/spec.md#scenario-all-five-rejections} */
  it("names all six reasons a photo is turned back", () => {
    const titles = Object.values(RETAKE_TIPS).map((t) => t.title);
    expect(titles).toEqual(
      expect.arrayContaining([
        "Too dark",
        "Tinted light",
        "Filter detected",
        "No face found",
        "Face too small",
        "More than one face",
      ]),
    );
    for (const title of titles) expect(text(out)).toContain(title);
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-a-face-too-small-is-a-rejection-too} */
  it("names a face too small in the list and in the FAQ", () => {
    expect(text(out)).toContain("Face too small");
    expect(text(out)).toContain(
      "The photo check found something that would throw off your result: too little light, tinted light, a filter, no face in the frame, a face too small to read, or more than one face. You get one tip to fix it, then retake.",
    );
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-photo-and-quiz-disagree} */
  it("says the photo counts for more, promises no right answer, and links on", () => {
    expect(text(out)).toContain(AGREEMENT_COPY.differ.body);
    expect(text(out)).not.toMatch(/never (a )?wrong|always (right|correct)|guarantee/i);
    for (const href of ["/sample-report", "/privacy", "/color-analysis-gpt-alternative"])
      expect(out).toContain(`href="${href}"`);
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-when-the-crop-is-uploaded} */
  it("says the crop is uploaded after the check and the quiz, with no agreement step", () => {
    expect(text(out)).toContain(
      "Only a crop of your face is uploaded, after the photo passes the check and you finish the quiz.",
    );
    expect(text(out)).toContain(
      "The rest of your photo never leaves your phone. No part of the photo is uploaded until it passes the check and you finish the quiz.",
    );
    expect(text(out)).not.toMatch(/you agree/i);
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-upload-note-speaks-of-the-photo-only} */
  it("speaks only of the photo in the upload note", () => {
    expect(text(out)).toContain(
      "The rest of your photo never leaves your phone. No part of the photo is uploaded until it passes the check and you finish the quiz.",
    );
    expect(text(out)).not.toContain("Nothing is uploaded until");
    expect(text(out)).not.toContain("The background and the rest of the photo");
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-faq-names-googles-copy} */
  it("names Google's copy in the photo FAQ", () => {
    expect(text(out)).toContain(
      "We delete our copy within 24 hours. Google may keep one up to 90 days for abuse checks.",
    );
    expect(text(out)).not.toContain("It is deleted within 24 hours");
  });
});

describe("/sample-report", () => {
  const out = html(<SampleReport />);

  /** {@link openspec/specs/site-content/spec.md#scenario-a-sample-not-a-report} */
  it("is marked a sample, shows six sections and the sample face, and offers no action", () => {
    expect(text(out)).toContain("This is a sample Soft Autumn report");
    expect(out.indexOf("This is a sample Soft Autumn report")).toBeLessThan(out.indexOf("<h1"));
    expect(text(out)).toContain("Section 6 of 6");
    expect(text(/<h1[^>]*>(.*?)<\/h1>/.exec(out)?.[1] ?? "")).toMatch(
      /sample color analysis report/i,
    );
    expect(out).toContain('href="/seasons/soft-autumn"');
    expect(imgs(out)).toEqual([SAMPLE_FACE, SAMPLE_FACE]);
    expect(text(out)).not.toMatch(/\b(Share|Save|Premium)\b/);
    expect(out).not.toContain("/api/");
    expect(out.lastIndexOf('href="/analyze"')).toBeGreaterThan(out.indexOf("Section 6 of 6"));
  });
});

describe("/color-analysis-gpt-alternative", () => {
  const out = html(<GptAlternative />);

  /** {@link openspec/specs/site-content/spec.md#scenario-the-retirement-facts} */
  it("states the date and what does not carry over, linking OpenAI's FAQ", () => {
    expect(text(out)).toContain("December 11, 2026");
    expect(text(out)).toMatch(/does not carry over/);
    expect(text(out)).toMatch(/custom actions do not transfer/);
    expect(out).toContain(
      'href="https://help.openai.com/en/articles/20001519-custom-gpt-retirement-and-migration-faq"',
    );
    expect(imgs(out)).toEqual([SAMPLE_FACE, SAMPLE_FACE]);
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-photo-checks-filter-claim} */
  it("names only the strong color filters the photo check catches", () => {
    expect(text(out)).toContain(
      "low light, tinted light, strong color filters, a missing face and more than one face",
    );
    expect(text(out)).not.toContain("tinted light, filters,");
  });
});

describe("example photos", () => {
  /** {@link openspec/specs/site-content/spec.md#scenario-alt-text-on-every-example} */
  it("each have alt text", () => {
    const photos = [...Object.values(TIP_PHOTOS).flatMap((t) => [t.good, t.bad]), SAMPLE_FACE];
    for (const p of photos) {
      expect(p.src).toMatch(/^\/images\/examples\/[a-z]+\.webp$/);
      expect(p.alt.trim().length, p.src).toBeGreaterThan(10);
    }
  });
});

describe("/ after the design review", () => {
  const out = html(<Landing />);

  /** {@link openspec/specs/site-content/spec.md#scenario-color-in-the-first-phone-screen} */
  it("shows a 12-chip strip with its caption and link between the headline and the actions, hidden from 1024 px", () => {
    const figure = /<figure class="([^"]*)">(.*?)<\/figure>/.exec(out);
    expect(figure?.[1]).toContain("lg:hidden");
    const inner = figure?.[2] ?? "";
    expect(inner.match(/class="sn-swatch-strip__chip"/g)).toHaveLength(12);
    expect(text(inner)).toContain("A Soft Autumn result: 12 of 30 colors.");
    expect(inner).toContain('href="/sample-report"');
    expect(inner).not.toContain("sn-swatch__hex");
    const at = out.indexOf("<figure");
    expect(out.indexOf("Find your colors from one selfie.")).toBeLessThan(at);
    expect(at).toBeLessThan(out.indexOf("Take a selfie"));
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-every-season-linked} */
  it("gives each season an h3 linking to its page and a chip strip with hidden names and no hex", () => {
    for (const slug of SEASON_SLUGS) {
      const name = seasonName(slug);
      expect(out).toMatch(
        new RegExp(`<h3 class="h3[^"]*"><a [^>]*href="/seasons/${slug}"[^>]*>${escape(name)}`),
      );
      const strip = new RegExp(
        `<ul class="sn-swatch-strip"[^>]*aria-label="${escape(name)} colors"[^>]*>(.*?)</ul>`,
      ).exec(out)?.[1];
      const names = [...(strip ?? "").matchAll(/sn-visually-hidden">([^<]*)</g)].map((m) => m[1]);
      expect(names, slug).toEqual(PALETTES[slug].highlights.slice(0, 4).map((c) => c.name));
      expect(strip).not.toContain("sn-swatch__hex");
    }
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-a-desktop-window} */
  it("swaps the hero's fills from 1024 px, so upload is primary on a desktop", () => {
    const hero = out.slice(0, out.indexOf("This is a Soft Autumn"));
    const selfie = /<a [^>]*class="([^"]*)"[^>]*>(?:(?!<\/a>).)*Take a selfie<\/a>/.exec(hero)?.[1];
    const upload = /<a [^>]*class="([^"]*)"[^>]*>(?:(?!<\/a>).)*Upload a photo<\/a>/.exec(
      hero,
    )?.[1];
    expect(selfie).toContain("sn-btn--primary");
    expect(selfie).toContain("sn-btn--lg-swap");
    expect(upload).toContain("sn-btn--secondary");
    expect(upload).toContain("sn-btn--lg-swap");
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-closing-action} */
  it("ends on Start with a selfie as the primary action", () => {
    const actions = [...out.matchAll(/<a [^>]*class="([^"]*sn-btn[^"]*)"[^>]*>(.*?)<\/a>/g)];
    const last = actions.at(-1);
    expect(text(last?.[2] ?? "").trim()).toBe("Start with a selfie");
    expect(last?.[1]).toContain("sn-btn--primary");
  });
});

describe("palette first on a phone", () => {
  /** {@link openspec/specs/site-content/spec.md#scenario-the-palette-comes-first-on-a-phone} */
  it("puts a season page's palette after the tagline and before the summary and description", async () => {
    const out = await seasonPage("soft-autumn");
    const copy = SEASON_COPY["soft-autumn"];
    const palette = out.indexOf('aria-label="The Soft Autumn palette"');
    expect(out.indexOf(copy.tagline)).toBeLessThan(palette);
    expect(palette).toBeLessThan(out.indexOf(copy.summary));
    const about = SEASON_CONTENT["soft-autumn"].about[0] ?? "";
    expect(palette).toBeLessThan(out.indexOf(about.slice(0, 20)));
    expect(palette).toBeLessThan(out.indexOf("Undertone"));
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-sample-on-a-phone} */
  it("puts the sample's palette after its tagline, below a banner whose action is secondary", () => {
    const out = html(<SampleReport />);
    const banner = out.slice(0, out.indexOf("<h1"));
    const action = /<a [^>]*class="([^"]*)"[^>]*>(?:(?!<\/a>).)*Find my colors<\/a>/.exec(banner);
    expect(action?.[1]).toContain("sn-btn--secondary");
    expect(banner).not.toContain("sn-btn--primary");
    const palette = out.indexOf('aria-label="Your Soft Autumn palette"');
    expect(out.indexOf("Warm, soft and earthy.")).toBeLessThan(palette);
    expect(palette).toBeLessThan(out.indexOf(SEASON_COPY["soft-autumn"].summary));
  });
});

describe("the sample face's cut-out", () => {
  const MASK = "/images/examples/face-mask.png";

  /** {@link openspec/specs/site-content/spec.md#scenario-the-sample-draping-pair} */
  it.each([
    ["/sample-report", () => html(<SampleReport />)],
    ["/color-analysis-gpt-alternative", () => html(<GptAlternative />)],
  ])("cuts the sample face out with its static outline on %s", (_path, render) => {
    const slots = render().match(/<div class="sn-slot sn-drape__face[^"]*"[^>]*>/g) ?? [];
    expect(slots).toHaveLength(2);
    for (const slot of slots) {
      expect(slot).toContain("sn-drape__face--cut");
      expect(slot).toContain(`--sn-face-mask:url(&quot;${MASK}&quot;)`);
    }
  });

  /** {@link openspec/specs/site-content/spec.md#scenario-the-sample-draping-pair-is-captioned} */
  it("captions the sample draping pair as an example face on both pages", () => {
    for (const out of [html(<SampleReport />), html(<GptAlternative />)]) {
      const after = out.slice(out.lastIndexOf("sn-drape"));
      const next = after.search(/<h[23]|<section/);
      expect(text(next < 0 ? after : after.slice(0, next))).toContain(
        "An AI-made example face, to show how draping looks. These colors are not her analyzed result.",
      );
    }
  });

  /** {@link openspec/specs/site-content/spec.md#requirement-the-sample-face-is-cut-out-like-a-real-reports} */
  it("ships the outline as a PNG beside the sample face", () => {
    const file = path.resolve(import.meta.dirname, "../../../public", MASK.slice(1));
    expect(fs.readFileSync(file).subarray(0, 4)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  });
});
