import { describe, expect, it } from "vitest";
import { fill } from "@/components/blocks/shared";
import type { PlaceholderContext } from "@/lib/domain";
import { CAPTION_TOKEN, PRICE_TOKEN } from "./contract";
import {
  dropPriceSentences,
  resolvePrice,
  withPrice,
  withPriceRichText,
  type PriceSnippet,
  type SantehPrice,
} from "./price";

const NBSP = " ";
const CAPTION = "Ориентировочная цена на 30.11.2026, цена в договоре фиксируется.";
const INCLUDED = "В цену входит: […].";

const textNode = (text: string) => ({ type: "text", version: 1, text });

/** Lexical state with one paragraph per argument (a list of text nodes each). */
const state = (...paragraphs: string[][]) => ({
  root: {
    type: "root",
    children: paragraphs.map((texts) => ({
      type: "paragraph",
      version: 1,
      children: texts.map(textNode),
    })),
    direction: "ltr" as const,
    format: "" as const,
    indent: 0,
    version: 1,
  },
});

const snippet = (title: string | null, ...paragraphs: string[]): PriceSnippet => ({
  title,
  content: state(...paragraphs.map((text) => [text])),
});

const PRICE: SantehPrice = {
  label: `от 20${NBSP}800${NBSP}₽/м²`,
  amount: `20${NBSP}800${NBSP}₽/м²`,
  caption: CAPTION,
  included: INCLUDED,
};

describe("resolvePrice", () => {
  it("reads the label, amount and both paragraphs", () => {
    expect(resolvePrice(snippet(PRICE.label, CAPTION, INCLUDED))).toEqual(PRICE);
  });

  it("makes plain spaces of the price non-breaking", () => {
    expect(resolvePrice(snippet(" от 20 800 ₽/м² ", CAPTION, INCLUDED))).toEqual(PRICE);
  });

  it("skips blank paragraphs; the included part is optional", () => {
    expect(resolvePrice(snippet(PRICE.label, "", CAPTION, " ", INCLUDED))).toEqual(PRICE);
    expect(resolvePrice(snippet(PRICE.label, CAPTION))).toEqual({ ...PRICE, included: "" });
  });

  it("missing snippet, no title or empty content → null", () => {
    expect(resolvePrice(null)).toBeNull();
    expect(resolvePrice(undefined)).toBeNull();
    expect(resolvePrice(snippet(null, CAPTION))).toBeNull();
    expect(resolvePrice(snippet("  ", CAPTION))).toBeNull();
    expect(resolvePrice(snippet(PRICE.label))).toBeNull();
    expect(resolvePrice(snippet(PRICE.label, "  "))).toBeNull();
    expect(resolvePrice({ title: PRICE.label, content: null })).toBeNull();
  });
});

describe("withPrice", () => {
  const text = `От ${PRICE_TOKEN}. ${CAPTION_TOKEN} Считаем по плану.`;

  it("replaces every token", () => {
    expect(withPrice(text, PRICE)).toBe(`От ${PRICE.amount}. ${CAPTION} Считаем по плану.`);
    expect(withPrice(`${PRICE_TOKEN} / ${PRICE_TOKEN}`, PRICE)).toBe(
      `${PRICE.amount} / ${PRICE.amount}`
    );
  });

  it("inserts the price literally, without replacement patterns", () => {
    expect(withPrice(PRICE_TOKEN, { ...PRICE, amount: "$& $1" })).toBe("$& $1");
  });

  it("no price: null for a text with a token, other texts unchanged", () => {
    expect(withPrice(text, null)).toBeNull();
    expect(withPrice(CAPTION_TOKEN, null)).toBeNull();
    expect(withPrice("Размеры по чертежу.", null)).toBe("Размеры по чертежу.");
    expect(withPrice("Размеры по чертежу.", PRICE)).toBe("Размеры по чертежу.");
  });
});

describe("withPriceRichText", () => {
  it("replaces tokens in nested text nodes and leaves the source untouched", () => {
    const source = state([`От ${PRICE_TOKEN}.`], [CAPTION_TOKEN, " По плану."]);
    const before = structuredClone(source);
    expect(withPriceRichText(source, PRICE)).toEqual(
      state([`От ${PRICE.amount}.`], [CAPTION, " По плану."])
    );
    expect(source).toEqual(before);
  });

  it("no price: null with a token, a copy without one", () => {
    expect(withPriceRichText(state([`От ${PRICE_TOKEN}.`]), null)).toBeNull();
    const plain = state(["Размеры по чертежу."]);
    const copy = withPriceRichText(plain, null);
    expect(copy).toEqual(plain);
    expect(copy?.root).not.toBe(plain.root);
  });

  it("a token split between text nodes → null", () => {
    expect(withPriceRichText(state(["От {цена", "_hpl}."]), PRICE)).toBeNull();
  });
});

describe("dropPriceSentences", () => {
  it("removes only the sentences with a token", () => {
    expect(dropPriceSentences(`Кабины из HPL. От ${PRICE_TOKEN}. Расчёт по чертежу.`)).toBe(
      "Кабины из HPL. Расчёт по чертежу."
    );
    expect(dropPriceSentences(`От ${PRICE_TOKEN}.`)).toBe("");
  });

  it("the caption token is a sentence of its own", () => {
    expect(dropPriceSentences(`Кабины. ${CAPTION_TOKEN} Считаем по плану.`)).toBe(
      "Кабины. Считаем по плану."
    );
  });

  it("returns a text without tokens unchanged", () => {
    const text = `Раз.  Два,${NBSP}три`;
    expect(dropPriceSentences(text)).toBe(text);
  });
});

describe("page placeholders", () => {
  it.each([undefined, 10])("fill() leaves both tokens unchanged (thickness %s)", (thickness) => {
    const ctx: PlaceholderContext = {
      prices: { items: [], priceDate: null, staleAfterDays: 30 },
      promo: null,
      now: new Date("2026-11-30T00:00:00Z"),
      conditions: "",
      contacts: "",
      requisites: "",
      phone: "",
      ...(thickness === undefined ? {} : { thickness }),
    };
    const text = `От ${PRICE_TOKEN}. ${CAPTION_TOKEN}`;
    expect(fill(text, ctx)).toBe(text);
  });
});
