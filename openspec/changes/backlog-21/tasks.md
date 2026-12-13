## 1. Spec delta

- [x] 1.1 `site-content` delta: the Claude listing link and its scenario

## 2. Test, then code

- [x] 2.1 Replace the "no listing yet" test in `apps/web/src/app/(site)/color-analysis-gpt-alternative/chat-plugin.test.tsx` with a failing test that the section links the Claude listing ({@link openspec/specs/site-content/spec.md#scenario-the-plugin-section-links-its-claude-listing}) (BL-117)
- [x] 2.2 Add the link in `apps/web/src/app/(site)/color-analysis-gpt-alternative/page.tsx` until 2.1 passes; record the listing in `docs/chat-plugin-listing.md`; delete BL-117 from `docs/backlog.md`

## 3. Verify, review, archive, ship

- [ ] 3.1 `pnpm fix`, `pnpm test`, `pnpm test:eval`
- [ ] 3.2 `/code-review high` in a fresh subagent; fix, log the rest as new BL items
- [ ] 3.3 Archive (no Tracker), push, PR, auto-merge with a merge commit
