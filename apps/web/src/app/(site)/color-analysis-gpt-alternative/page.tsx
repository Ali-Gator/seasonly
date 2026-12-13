import { PALETTES, RETAKE_TIPS } from "@seasonly/analysis";
import Link from "next/link";

import { Button, DrapingPair, Icon, Note, SwatchGrid } from "@/components/ds";
import { SAMPLE_FACE, SAMPLE_FACE_CAPTION, SAMPLE_FACE_MASK } from "@/lib/site-content/images";
import { softAutumnColors } from "@/lib/site-content/sample";
import { ORIGIN, pageMetadata } from "@/lib/site/routes";

export const metadata = pageMetadata("/color-analysis-gpt-alternative");

const SOURCE =
  "https://help.openai.com/en/articles/20001519-custom-gpt-retirement-and-migration-faq";

const palette = PALETTES["soft-autumn"];

/** The plugin's server address, for a custom connector. */
const MCP_URL = `${ORIGIN}/api/mcp`;

/** The published ChatGPT plugin directory listing (2026-11-10). */
const CHATGPT_LISTING =
  "https://chatgpt.com/plugins/plugin_asdk_app_6acbdb86f03c81919029b7db183ef3dc";

/** The published Claude Connectors Directory listing (2026-12-13). */
const CLAUDE_LISTING = "https://claude.ai/directory/connectors/seasonly";

/** The board's 8 sample colors, read by name from the Soft Autumn palette. */
const SAMPLE = softAutumnColors([
  "Terracotta",
  "Camel",
  "Sage",
  "Deep Teal",
  "Dusty Rose",
  "Olive",
  "Soft Coral",
  "Mushroom",
]);

const SECTION = "flex flex-col gap-(--space-4) border-t border-(--line) pt-(--space-6)";

/**
 * The color analysis GPT alternative, from canvas board "GptAlternative". Every retirement fact
 * is OpenAI's, from its FAQ, checked October 10, 2026 (t9-site-content task 3.9)
 * and again on December 11, 2026, the retirement date (backlog-20).
 *
 * {@link openspec/specs/site-content/spec.md#requirement-the-gpt-alternative-page-states-only-sourced-facts}
 */
export default function Page() {
  return (
    <div className="flex max-w-[720px] flex-col gap-(--space-12)">
      <section className="flex flex-col gap-(--space-4)">
        <p className="overline">Color analysis GPT alternative</p>
        <h1 className="h1">The color analysis GPT has retired. Your colors don&apos;t have to.</h1>
        <p className="lead text-(--ink-muted)">
          OpenAI retired custom GPTs on December 11, 2026, color analysis GPTs among them, with a
          later date for some Enterprise workspaces. Seasonly finds your season from one selfie and
          four questions, with a photo check, a draping preview and a palette with hex codes.
        </p>
        <Button href="/analyze" block className="lg:w-auto lg:self-start">
          <Icon name="camera" size={18} />
          Find my colors
        </Button>
        <p className="caption text-center text-(--ink-muted) lg:text-left">
          Free while we are in early access. No account needed.
        </p>
      </section>

      <section aria-labelledby="changes-title" className={SECTION}>
        <h2 className="h2" id="changes-title">
          What changed on December 11
        </h2>
        <p className="text-(--ink-muted)">
          OpenAI says custom GPTs and their pages became inaccessible on that date, so color
          analysis GPTs stopped working along with every other custom GPT.
        </p>
        <p className="text-(--ink-muted)">
          Your past chats stay: OpenAI says existing conversations with custom GPTs remain
          accessible after retirement. The GPT itself does not carry over. Its creator can move it
          to a ChatGPT plugin, but using the GPT does not give you access to that plugin, and the
          GPT&apos;s chosen model and custom actions do not transfer.
        </p>
        <p className="caption text-(--ink-muted)">
          Source: <a href={SOURCE}>OpenAI, Custom GPT retirement and migration FAQ</a>, checked
          December 11, 2026.
        </p>
        <Note icon="info" title="Keep your result">
          Your season from the GPT is still in your past chats. Note it and the colors you liked.
        </Note>
      </section>

      <section aria-labelledby="same-title" className={SECTION}>
        <h2 className="h2" id="same-title">
          What works the same way
        </h2>
        <ul className="flex flex-col gap-(--space-3)">
          {[
            "You share one selfie.",
            "You get one of the 12 seasons.",
            "You get colors to wear and colors to avoid.",
          ].map((line) => (
            <li key={line} className="flex items-start gap-(--space-3)">
              <Icon name="check" size={18} />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="adds-title"
        className="flex flex-col gap-(--space-8) border-t border-(--line) pt-(--space-6)"
      >
        <h2 className="h2" id="adds-title">
          What Seasonly adds
        </h2>

        <div className="flex flex-col gap-(--space-3)">
          <h3 className="h3">A photo check</h3>
          <p className="text-(--ink-muted)">
            Before your photo is read, your phone checks it for low light, tinted light, strong
            color filters, a missing face and more than one face. A bad photo gets one retake tip
            instead of a season read from it.
          </p>
          <Note tone="danger" title={RETAKE_TIPS.tint.title}>
            {RETAKE_TIPS.tint.message}
          </Note>
          <Note icon="sun" title="Retake tip">
            {RETAKE_TIPS.tint.tip}
          </Note>
        </div>

        <div className="flex flex-col gap-(--space-3)">
          <h3 className="h3">A draping preview</h3>
          <p className="text-(--ink-muted)">
            Your face crop on your best and your worst color, side by side, so you can see the
            difference yourself.
          </p>
          <DrapingPair
            best={palette.draping.best}
            worst={palette.draping.worst}
            faceSrc={SAMPLE_FACE.src}
            faceAlt={SAMPLE_FACE.alt}
            faceMaskSrc={SAMPLE_FACE_MASK}
          />
          <p className="caption text-(--ink-muted)">{SAMPLE_FACE_CAPTION}</p>
        </div>

        <div className="flex flex-col gap-(--space-3)">
          <h3 className="h3">A palette with hex codes</h3>
          <p className="text-(--ink-muted)">
            Every color has a name and a hex code, so you can match it in a shop or an app.
          </p>
          <SwatchGrid colors={SAMPLE} columns={4} label="A sample Soft Autumn palette" />
          <Link href="/sample-report" className="label sn-navlink">
            See a full sample report
            <Icon name="arrow-right" size={18} />
          </Link>
        </div>

        <Note icon="clock" title="Your photo is deleted within 24 hours">
          Only a crop of your face is uploaded. We keep your report, not your photo.
        </Note>
      </section>

      {/* The plugin's public documentation: both directories link here. A directory listing is
          linked only once it is published. {@link openspec/specs/site-content/spec.md#requirement-the-gpt-alternative-page-documents-the-chat-plugin} */}
      <section id="chat-plugin" aria-labelledby="plugin-title" className={SECTION}>
        <h2 className="h2" id="plugin-title">
          Use Seasonly in ChatGPT and Claude
        </h2>
        <p className="text-(--ink-muted)">
          The Seasonly plugin asks you the same four questions in the chat. It gives you your season
          family and 6 of its colors, each with its name and hex code, and a link to the photo
          analysis here for your exact season. It is published by Oleg Gordienov, an individual in
          Bulgaria.
        </p>
        <Note icon="camera" title="It takes no photo">
          Only your four answers reach the plugin, and it stores nothing.
        </Note>
        <div className="flex flex-col gap-(--space-3)">
          <h3 className="h3">How to add it</h3>
          <a href={CHATGPT_LISTING} className="label sn-navlink self-start">
            Add Seasonly in ChatGPT
            <Icon name="arrow-right" size={18} />
          </a>
          <a href={CLAUDE_LISTING} className="label sn-navlink self-start">
            Add Seasonly in Claude
            <Icon name="arrow-right" size={18} />
          </a>
          <p className="text-(--ink-muted)">
            Or add it as a custom connector in ChatGPT or Claude, with this server address:
          </p>
          <p className="label self-start rounded-(--radius-md) border border-(--line) bg-(--surface) px-(--space-4) py-(--space-3) [overflow-wrap:anywhere]">
            {MCP_URL}
          </p>
        </div>
        <Link href="/privacy#chat-plugin" className="label sn-navlink self-start">
          How the plugin handles your data
          <Icon name="arrow-right" size={18} />
        </Link>
      </section>

      <section className={SECTION}>
        <h2 className="h2">Find your season again</h2>
        <p className="text-(--ink-muted)">
          One daylight selfie and four quick questions. Free while we are in early access.
        </p>
        <Button href="/analyze" block className="lg:w-auto lg:self-start">
          <Icon name="camera" size={18} />
          Find my colors
        </Button>
      </section>
    </div>
  );
}
