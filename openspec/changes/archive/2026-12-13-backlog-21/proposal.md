## Why

Anthropic approved Seasonly as a community connector, and the user published the Claude Connectors Directory listing on 2026-12-13 at `https://claude.ai/directory/connectors/seasonly`. The plugin section on `/color-analysis-gpt-alternative` links only the ChatGPT listing, though the requirement asks for a link to each published directory listing. The test that guarded against an unpublished Claude link (BL-117) now has nothing left to guard and blocks the link.

## What Changes

- The section "Use Seasonly in ChatGPT and Claude" links the Claude listing under "How to add it", after the ChatGPT link and above the custom-connector address.
- The test "links no directory listing before one is published" becomes a cited test that the Claude listing is linked (BL-117).
- `docs/chat-plugin-listing.md` records the published listing.

## Members

- BL-117: the "no listing yet" test guards the wrong URLs.

**Base branch:** `origin/main` at 0ab4b61.

**Approved test edits:** replace "links no directory listing before one is published" in `chat-plugin.test.tsx` with a test that the section links the Claude listing, approved by the user on 2026-12-13.

**Approved copy:** the link text "Add Seasonly in Claude", approved by the user on 2026-12-13.
