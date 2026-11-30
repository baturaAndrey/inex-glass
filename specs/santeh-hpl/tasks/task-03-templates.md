# Task 03: Templates and routes

## Status

complete

## Wave

2

## Description

Server templates of the two HPL pages, built from the approved Paper mockups. Content comes only from the `pages` document and the price snippet.

## Dependencies

**Depends on:** task-01-contract.md
**Blocks:** task-04-verify.md

**Context from dependencies:** `src/lib/santeh/contract.ts` (paths, `SANTEH_ANCHORS`, price keys), `get-price.ts` (`getSantehPrice(key)` → `{ label, amount, caption, included } | null`), `price.ts` (`withPrice`, `dropPriceSentences`). Task 02 (parallel) seeds blocks with these types and anchors. Main: hero; cards types(5), objects(12), material(5, `sub`), node-photos(2), layouts(5), why(1), docs(1); callout limits, prepare; table compare, nodes, sizes; cta price; steps steps; faq; form. Shower: hero; cards types(4), material(1); table nodes, sizes, glass; cta send; faq; form. Every block is optional for the template.

## Files to Create

- `src/components/santeh/santeh-page.tsx`, `shower-page.tsx` — page composition
- `src/components/santeh/sections.tsx` — sections; `schemes.tsx` — SVG schemes of layouts and shower cabins
- `src/components/santeh/metadata.ts` — `fixedPageMetadata` with the price tokens replaced
- `src/app/(site)/_fixed/santehnicheskie-peregorodki/page.tsx`, `src/app/(site)/_fixed/santehnicheskie-peregorodki/dushevye/page.tsx`

## Files to Modify

- `src/app/(site)/[[...slug]]/fixed-paths.ts`, `fixed-routes.ts` — two entries each

## Technical Details

Pattern: `src/components/engineering/production-page.tsx` (`getPageByPath`, `redirectIfExists`, `NotFoundResponse`, `pageBlockContext`, `blockPicker`, `SectionsStack`, `PageShell showConditions={false} quiz={false}`, `RenderBlocks` for the remaining blocks, `CreamBlock` + `DrawingPanel`). Read the mockups through the Paper MCP (`get_jsx`, file «Scratchpad», artboards `2560_santeh-hpl`, `2560_santeh-hpl_dushevye`, `375_santeh-hpl`); when unavailable, follow this list:

1. Hero: `ProcessingHero`, H1, lead, terms checklist. «Минимальный заказ […]» and «Срок изготовления от […] рабочих дней» are code constants of this component until the customer answers; plus `kpText` and `priceFixedText` from the `conditions` global. Never show the glass minimum and lead time. Price under the terms: label 30/24 px bold, caption + included 14 px; omitted without a snippet. Pass the price through an existing slot; do not edit `processing-hero.tsx`.
2. types: 5 cards in a row (photo 250 px high); ≤1365 three, ≤1100 two, ≤599 the first card full width, the rest two per row.
3. objects: grid 6 × 2, photo 200 px, title 18, text 16; ≤1365 four, ≤1100 three, ≤599 two per row (title only).
4. material: text + callout on the left (700 px), definition list on the right.
5. compare: semantic table, HPL column tinted `primary-light`; ≤599 a card per parameter.
6. nodes: two photos on the left (560 px), definition table on the right.
7. sizes | layouts: two white panels; schemes 120 × 64 in `navy` and `brand` tokens.
8. price: `primary-dark` panel, heading and text left, price label 48 px and caption right.
9. steps: 6 columns with a 2 px `brand` top line and a 32 px number; below, the «Что подготовить» plate `primary-light`.
10. why | docs: photo + two panels.
11. FAQ: heading left, existing accordion right, prices resolved, FAQPage JSON-LD once, with the same resolved text.
12. Form: `DrawingPanel` `formKey="drawing"`, params incl. `commentLabel`.

Shower: hero, 4 type cards with schemes, photo + «Почему HPL» | nodes panel, sizes | glass panel with the link «Стеклянные душевые перегородки» to `/dushevye-peregorodki/`, send panel (`primary-dark`), FAQ, form.

Reuse existing components (`DataTable`, `Compare`, accordion, `BlockImage`, engineering sections) where they fit the mockup. Tailwind with DESIGN.md tokens only, no new colours, no inline colours, one H1, images through `next/image` with `sizes`, hero preloaded. Touch targets ≥44 px. Title and description must not contain an unresolved token; without a snippet remove the sentences that have it.

Read `node_modules/next/dist/docs/` before relying on Next APIs.

## Acceptance Criteria

- [ ] Both fixed paths resolve; `fixed-paths.test.ts` passes
- [ ] Missing document → 404; missing block or snippet → the section is skipped, no crash
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` pass

## Review Amendments (binding, override the text above)

- Metadata: do not wrap `fixedPageMetadata`; repeat its steps (`src/components/company/fixed-page.ts`), replacing the tokens in `seo.title` / `seo.description` before `buildMetadata` (so openGraph and twitter are clean). No document → `NOT_FOUND_METADATA`.
- FAQ: take the block through `pick`, resolve the items once with `withPriceRichText` / `withPrice` and pass them to `ServiceFaq jsonLd`.
- Hero price: first element inside `actions` with `basis-full`, `actionsGap="tight"`.
- `DrawingPanel`: without a form block or `sub`, pass `sub="КП за 2–3 рабочих дня"` (the default adds «Заказы от 50 м²»). The same for `kpNote`.
- cta and callout titles come from `heading`.
