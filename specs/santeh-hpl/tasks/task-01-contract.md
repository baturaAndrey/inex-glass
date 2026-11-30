# Task 01: Contract, price resolver, form label, breadcrumbs

## Status

complete

## Wave

1

## Description

Shared ground for the pages `/santehnicheskie-peregorodki/` and `/santehnicheskie-peregorodki/dushevye/` (documents of the `pages` collection). The seed (task 02) and the templates (task 03) run in parallel and meet only through the contract module of this task.

## Dependencies

**Depends on:** None (Wave 1)
**Blocks:** task-02-seed.md, task-03-templates.md

## Files to Create

- `src/lib/santeh/contract.ts` — paths, anchors, snippet keys, tokens
- `src/lib/santeh/price.ts`, `src/lib/santeh/price.test.ts` — price tokens
- `src/lib/santeh/get-price.ts` — server loader over `getSnippets()` (`src/lib/cms/globals.ts`)

## Files to Modify

- `src/components/forms/drawing-form.tsx` — comment label from `params.commentLabel` (the file already has `paramText`); no other behaviour change
- `src/lib/seo/breadcrumbs.ts` — `SEGMENT_LABELS["santehnicheskie-peregorodki"] = { label: "Сантехнические перегородки из HPL", hasPage: true }`, plus its test

## Technical Details

```ts
// contract.ts: import-free
export const SANTEH_PATH = "/santehnicheskie-peregorodki/";
export const SANTEH_SHOWER_PATH = "/santehnicheskie-peregorodki/dushevye/";
export const SANTEH_ANCHORS = {
  types: "types", objects: "objects", material: "material", limits: "limits", compare: "compare",
  nodes: "nodes", nodePhotos: "node-photos", sizes: "sizes", layouts: "layouts", price: "price",
  steps: "steps", prepare: "prepare", why: "why", docs: "docs", glass: "glass", send: "send",
} as const;
export const SANTEH_PRICE_KEYS = { main: "santeh-hpl-price", shower: "santeh-hpl-dush-price" } as const;
export const PRICE_TOKEN = "{цена_hpl}"; // «20 800 ₽/м²» (NBSP as in DESIGN §10)
export const CAPTION_TOKEN = "{подпись_цены_hpl}"; // «Ориентировочная цена на 30.11.2026, цена в договоре фиксируется.»
```

A price snippet: `title` = «от 20 800 ₽/м²», `content` (rich text, two paragraphs) = the caption and «В цену входит: […].». `resolvePrice(snippet)` (pure) returns `{ label, amount, caption, included } | null`: `amount` is `label` without «от», `caption` / `included` are the plain text of the paragraphs. `withPrice(text, price)` replaces both tokens; when price is `null` it returns `null` for a text that contains a token (the caller drops that item), otherwise the text. `dropPriceSentences(text)` removes the sentences that contain a token (metadata without a snippet). Test that `fill()` leaves both tokens unchanged. Look for an existing Lexical plain-text helper before writing one. `getSantehPrice(key)` = snippet by key → `resolvePrice`.

## Acceptance Criteria

- [ ] Unit tests: full snippet, missing snippet, empty content, text without tokens, sentence removal
- [ ] `commentLabel` absent → the form is unchanged
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` pass

## Review Amendments (binding, override the text above)

- `drawing-form.tsx`: the form note is `paramText(params, "kpNote") ?? FORM_TEXTS.kpNote` (the default text says «от 50 м²», which must not appear on these pages).
- `src/components/forms/lead-body.ts` is also modified: add `commentLabel` and `kpNote` to `UI_PARAM_KEYS`; a test that they are absent from `body.params`.
- Add `withPriceRichText(state, price)` to `price.ts`: deep copy of a Lexical state with tokens replaced in text nodes; `null` when it has a token and price is `null`. Tested.
