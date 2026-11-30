# Task 04: Verification and docs

## Status

complete

## Wave

3

## Description

Prove the pages on a throwaway local database and a production build, fix what the check finds, record the decision in the docs.

## Dependencies

**Depends on:** task-02-seed.md, task-03-templates.md
**Blocks:** None

**Context from dependencies:** slice `santeh-hpl` seeds two draft documents, two price snippets and images; templates serve `/santehnicheskie-peregorodki/` and `/santehnicheskie-peregorodki/dushevye/`.

## Files to Modify

- `docs/inex/16-tz-razrabotka.md` — §9 (sanitary partitions move to inexglass.ru as HPL, decision 30.11.2026, redirects after indexation) and §11 (clarification: HPL is cut in our own workshop; montage wording unchanged)
- `AGENTS.md` PROJECT FACTS — one line: HPL sanitary partitions, decision, prices only in snippets, drafts until the customer confirms
- Files of tasks 01–03 — only to fix found defects

## Technical Details

Use a throwaway `*_test` database and `scripts/acceptance/local-stand.sh` (never the shared or prod DB). Seed the minimal set plus `santeh-hpl`. Then:

1. Draft: both URLs are 404 for a visitor and absent from `sitemap.xml`; `/api/preview/` shows them to staff.
2. Publish both documents locally, run the seed again: they stay published and unchanged; snippets have no duplicates.
3. Screenshots at 375 / 1366 / 1920 with Playwright, compared with the mockups; no horizontal scroll, one H1, «Рассчитать стоимость» in the first viewport; the form opens and submits a lead with the label and the comment.
4. Delete a price snippet: the pages render without prices and tokens.
5. View source: JSON-LD BreadcrumbList and FAQPage, title and description without tokens.
6. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm audit:content` (expected findings only: `[…]`), related e2e.

Revert regenerated `src/payload-types.ts` / `importMap.js`. Do not commit screenshots.

## Acceptance Criteria

- [ ] All six checks done, results (including failures) reported to the coordinator
- [ ] Docs updated

## Review Amendments (binding, override the text above)

- `local-stand.sh prepare` runs the full seed; then run `pnpm seed --only=santeh-hpl` with the stand env exported, otherwise it writes to the DB from `.env`. Print the DB name before every write; it must end with `_test`.
- MAX: set `MAX_ENABLED=false` and an empty `MAX_BOT_TOKEN` BEFORE the stand starts and verify it in the process env: the stand runs as production with jobs on, and the bot messages real people. Mail only to the local mailpit / a disabled transport. No lead may leave the machine; if this cannot be proven, do not submit the form.
- Also expected in the audit: warn `price-reference` for 20 800 / 22 500, and `audit:seo` on URLs outside 17-meta.
