# Requirements: santeh-hpl

## Summary

The customer moves the sanitary partitions section from inex.su to inexglass.ru as HPL partitions. Demand (the user's export): «сантехнические перегородки hpl» 580 (Russia), душевые HPL 198; one page per intent, so a main page plus «душевые». The page shows a price «от» and an image grid of 12 object types.

## Decisions (user, 2026-11-30)

- Pages: main + shower only. Urinal, children's and accessible cabins are parts of the main page.
- HPL is cut in our own workshop: «режем в своём цехе», never «собственное производство».
- Prices: 20 800 ₽/м² (main), 22 500 ₽/м² (shower).
- Minimum order and lead time are `[…]`. Photos: kie.ai. No portfolio objects (those on inex.su are ДСП and glass, not HPL).
- Flow: texts → Paper → code; texts and mockups are approved.

## Non-Goals

- No schema change, no migration, no new quiz type (the quiz is glass-only).
- No navigation, home or hub change, no 17-meta rows, no redirects, no prod run: release steps, see action-required.
- No pages per object type.

## Acceptance Criteria

- [ ] Both pages match the mockups and the copy at 375 / 1366 / 1920
- [ ] Documents are drafts after the seed; unpublished pages are 404 for visitors and absent from the sitemap; draft preview works
- [ ] Re-running the seed never overwrites editor changes and never unpublishes a page
- [ ] Prices, their date and captions exist only in the `snippets` global
- [ ] No `⟨?⟩` / `[уточнить]` / `[сверить]` in visible copy; unknown values stay `[…]`
- [ ] lint, typecheck, test and build pass

## Constraints

- `⟨?⟩` statements go into the draft document without the mark; the list of unconfirmed statements stays in the copy draft («Вопросы заказчику»). This is safe only because the documents are drafts.
- Publishing is a human decision after the customer answers.
- DESIGN.md, AGENTS.md, ТЗ §11 apply. Server components by default.
