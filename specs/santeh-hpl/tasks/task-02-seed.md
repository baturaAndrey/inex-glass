# Task 02: Draft documents, price snippets, media

## Status

complete

## Wave

2

## Description

Seed slice `santeh-hpl`: two draft `pages` documents, two price snippets, images. The copy source is `docs/inex/drafts/santeh-hpl-draft.md`, the parts between the `<!-- PAGE:main -->` / `<!-- PAGE:shower -->` markers. Transfer it verbatim; drop the `⟨?⟩` marks and the notes «До публикации сверить с официальным текстом», keep `[…]`.

## Dependencies

**Depends on:** task-01-contract.md
**Blocks:** task-04-verify.md

**Context from dependencies:** `src/lib/santeh/contract.ts` exports the paths, `SANTEH_ANCHORS` (block `anchorId`s), `SANTEH_PRICE_KEYS`, and the tokens `PRICE_TOKEN` / `CAPTION_TOKEN`. Templates (task 03, in parallel) place blocks by `blockType` + `anchorId`, so follow the table exactly.

## Files to Create

- `src/seed/content/santeh.ts`, `src/seed/slices/santeh.ts`, `src/seed/slices/santeh.test.ts`
- `src/seed/media/santeh/*.webp` — 22 images converted from `res/temp/santeh-hpl/*.jpg` (skip the `_*` files; hero 1920 px wide, others 900 px, quality about 80)

## Files to Modify

- `src/seed/index.ts` — slice `["santeh-hpl", seedSanteh]` after `engineering`

## Technical Details

Follow `src/seed/slices/engineering.ts` (block builders) and `constructions.ts` / `seed-media.ts` (images; mark them as placeholders as the project does; alt describes the picture, never «наш объект»). Hero buttons: «Рассчитать стоимость» (`kind: "form"`, `formKey: "drawing"`, primary, icon `calculator`) and «Отправить чертёж» (same form, secondary, `file-text`); `formParams` `{ label: "HPL: …", source: <path>, commentLabel: "Число кабин, город, пожелания" }` (shower: «Число душевых мест, город, пожелания»). Never the quiz.

| Page | Block | anchorId | Content |
|---|---|---|---|
| main | hero | — | lead, buttons, image `hero-main` |
| main | cards | types | 5 items, images `type-*`; shower links to the shower page |
| main | cards | objects | 12 items in the order of the copy, images `obj-*` |
| main | cards | material | 5 properties (title + text); `sub` = the «Что такое HPL» paragraph |
| main | callout | limits | «Ограничения» |
| main | table | compare | 4 columns, 6 rows |
| main | table | nodes | 7 rows |
| main | cards | node-photos | 2 items («Замок», «Опора») with images `node-lock`, `node-leg` |
| main | table | sizes | 5 rows; `sub` = intro, `footnote` = the «Три кабины…» sentences |
| main | cards | layouts | 5 items, no images (the template draws the schemes by index) |
| main | cta | price | heading + body |
| main | steps | steps | 6 steps |
| main | callout | prepare | «Что подготовить на объекте» |
| main | cards | why | 1 item «Почему Inex», image `node-workshop` |
| main | cards | docs | 1 item «Документы на перегородки» |
| main | faq | — | 7 items; prices via tokens |
| main | form | — | `formKey: drawing`, heading, sub, `submitLabel: «Получить расчёт»`, same `commentLabel` |
| shower | hero | — | image `hero-shower` |
| shower | cards | types | 4 items (the template draws the schemes by index) |
| shower | cards | material | 1 item «Почему HPL для душевой», image `type-shower` |
| shower | table | nodes | 5 rows |
| shower | table | sizes | 4 rows |
| shower | table | glass | 3 rows + `footnote`; the template adds the link to `/dushevye-peregorodki/` |
| shower | cta | send | «Что прислать для расчёта» |
| shower | faq | — | 4 items; prices via tokens |
| shower | form | — | as on main |

In the FAQ the price sentence is `От ${PRICE_TOKEN}. ${CAPTION_TOKEN}`; in `seo.description` the price is `${PRICE_TOKEN}`. The hero price is not a block: the template reads the snippet. If a block has no field listed above, use the closest existing field and tell the coordinator; never change the schema.

Documents: `slug` `santehnicheskie-peregorodki` (parent null) and `dushevye` (parent = the first), `template: "generic"`, `hideConditions` and `hideQuizCta` true, `_status: "draft"`, `seo` from the copy. `upsertByPath` WITHOUT `overwrite`; a run after publishing must not turn a page back into a draft (read `src/seed/context.ts`, `marker.ts`; check the `draft: true` semantics).

Snippets: append only the missing keys to `snippets.items`, keeping every existing item unchanged; existing price keys are not overwritten. `usageNote`: «Цена раздела HPL: меняется только здесь».

## Acceptance Criteria

- [ ] Unit test: the block/anchor table holds for both pages; no `⟨?⟩`, `[уточнить]`, `[сверить]`; no literal «20 800» / «22 500» outside the snippets; no stop words (`src/lib/domain/stop-words.ts`); status draft
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` pass
- [ ] Generated files (`payload-types.ts`, `importMap.js`) are not changed

## Review Amendments (binding, override the text above)

- `formParams` / form `params` also carry `kpNote: "КП за 2–3 рабочих дня."` and `title` = the button text (otherwise the dialog title is the label «HPL: …»).
- faq: `mode: "inline"`, `heading: "Вопросы и ответы"`.
- `upsertByPath(…, { overwrite: false, draft: true })`: explicit `false`, because the default is `ctx.force`. `draft: true` skips field validation, so the unit test checks the structure of tables, links and buttons.
- Snippets: do not use `upsertGlobal` / `seedSnippets`. `findGlobal({ slug: "snippets", depth: 0, overrideAccess: true })`; no `samples` key → throw «сначала --only=globals»; then `payload.updateGlobal` with the old items (with their ids) + the missing ones, `context: SEED_REQUEST_CONTEXT`.
- table nodes of the shower page has columns «Узел», «Решение»; the nodes table of the main page likewise. `footnote` is in `block.table.footnote`, `sub` in the block. Card link: `{ type: "custom", url: SANTEH_SHOWER_PATH, label }`. cta and callout: the title goes to `heading`, `body` through `paragraphs()`. One-item cards (why, docs, shower material): the title only in `items[0].title`. hero: `variant: "ctHero"`, `showTerms: false`.
- `breadcrumbLabel`: «Сантехнические перегородки из HPL» / «Душевые».
- Images: `ensureSeedImage` with `{ group: "santeh", file: "hero-main.webp", temporary: true }`.
- The slice test uses `vi.mock("../context")` and `vi.mock("../seed-media")` as in `glazing-mirrors.test.ts`.
