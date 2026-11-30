import { NBSP } from "@/lib/domain";
import { lexicalToPlainText } from "@/payload/utils/lexical-text";
import type { Snippet } from "@/payload-types";
import { CAPTION_TOKEN, PRICE_TOKEN } from "./contract";

/**
 * Price of the HPL pages: lives only in the `snippets` global, texts refer to it through tokens.
 * Pure functions; the loader is `./get-price.ts`.
 */

type SnippetItem = NonNullable<Snippet["items"]>[number];
/** Fields the resolver reads (Payload item or a test fixture). */
export type PriceSnippet = Pick<SnippetItem, "title" | "content">;

export interface SantehPrice {
  /** «от 20 800 ₽/м²» */
  label: string;
  /** «20 800 ₽/м²» */
  amount: string;
  /** «Ориентировочная цена на 30.11.2026, цена в договоре фиксируется.» */
  caption: string;
  /** What the price includes; empty when the snippet has no second paragraph (as seeded). */
  included: string;
}

type LexicalNode = { text?: unknown; children?: unknown };

const FROM_PREFIX = /^от\s+/iu;
/** An editor types plain spaces: «20 800 ₽» must not break across lines. */
const BREAKABLE_PRICE_SPACE = /(?<=\d)\s+(?=[\d₽])/gu;
/** End of a sentence. The caption token counts as one: it expands to a sentence with a full stop. */
const SENTENCE_BREAK = /(?<=[.!?…]|\{подпись_цены_hpl\})\s+/u;

const isNode = (value: unknown): value is LexicalNode =>
  typeof value === "object" && value !== null;

const hasToken = (text: string): boolean =>
  text.includes(PRICE_TOKEN) || text.includes(CAPTION_TOKEN);

// Replacer functions: a «$» in the CMS text must not be read as a replacement pattern.
const replaceTokens = (text: string, price: SantehPrice): string =>
  text.replaceAll(PRICE_TOKEN, () => price.amount).replaceAll(CAPTION_TOKEN, () => price.caption);

/**
 * Price from a snippet item. `null` for a missing item and for one without a title or a caption:
 * a price is never shown without its date (DESIGN.md §10).
 */
export function resolvePrice(snippet: PriceSnippet | null | undefined): SantehPrice | null {
  const label = snippet?.title?.trim().replace(BREAKABLE_PRICE_SPACE, NBSP) ?? "";
  const [caption = "", included = ""] = (snippet?.content?.root.children ?? [])
    .map((node) => lexicalToPlainText({ root: node }).replace(/\n/g, " "))
    .filter((text) => text !== "");
  const amount = label.replace(FROM_PREFIX, "");
  return amount && caption ? { label, amount, caption, included } : null;
}

/** Text with both tokens replaced; `null` when it has a token and there is no price. */
export function withPrice(text: string, price: SantehPrice | null): string | null {
  if (!hasToken(text)) return text;
  return price ? replaceTokens(text, price) : null;
}

function replaceInNode(node: LexicalNode, price: SantehPrice): void {
  if (typeof node.text === "string") node.text = replaceTokens(node.text, price);
  if (!Array.isArray(node.children)) return;
  for (const child of node.children) if (isNode(child)) replaceInNode(child, price);
}

/**
 * Deep copy of a Lexical state with the tokens replaced in its text nodes. `null` when it has a
 * token and there is no price, or when formatting splits a token between text nodes: a raw token
 * must not reach the page.
 */
export function withPriceRichText<T extends { root: object }>(
  state: T,
  price: SantehPrice | null
): T | null {
  const copy = structuredClone(state);
  if (price) replaceInNode(copy.root, price);
  return hasToken(lexicalToPlainText(copy)) ? null : copy;
}

/** Text without the sentences that contain a token (metadata when there is no snippet). */
export function dropPriceSentences(text: string): string {
  if (!hasToken(text)) return text;
  return text
    .split(SENTENCE_BREAK)
    .filter((sentence) => !hasToken(sentence))
    .join(" ");
}
