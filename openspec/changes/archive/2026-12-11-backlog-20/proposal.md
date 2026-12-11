## Why

OpenAI's custom GPT retirement FAQ (help article 20001519, checked 2026-12-11) still gives December 11, 2026 as the standard retirement date, and that date has come. `/color-analysis-gpt-alternative` still says the GPT "is retiring" in its title, description, h1 and lead, and its "What changes" section and "Keep your result" note speak of a date in the future.

## What Changes

- The description and h1 say the color analysis GPT "has retired"; the lead says OpenAI "retired" custom GPTs on December 11, 2026, with a later date for some Enterprise workspaces (no deferral date is quoted: the FAQ gives February 28, 2027 for approved Enterprise and FedRAMP workspaces, where BL-27 had recorded February 11).
- The section heading becomes "What changed on December 11", its first paragraph moves to the past tense, and the "Keep your result" note no longer says "before then": it points to the past chats, which OpenAI says stay accessible.
- The source caption, the page's doc comment and the `site-content` spec record the re-check on 2026-12-11.
- `site-structure`: the route table describes the page as "For users of the retired GPT".

## Members

- BL-27 (deleted from `docs/backlog.md`).

**Base branch:** `origin/main` at 1b2c197.

**Approved test edits:** none. The existing retirement-facts test still passes unchanged.

**Approved copy:** none yet. The past-tense copy was written by a scheduled run and waits for the user's review on the PR.
