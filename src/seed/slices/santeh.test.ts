import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { checkStopWords } from "@/lib/domain";
import {
  CAPTION_TOKEN,
  PRICE_TOKEN,
  SANTEH_PATH,
  SANTEH_PRICE_KEYS,
  SANTEH_SHOWER_PATH,
} from "@/lib/santeh/contract";
import { resolvePrice, withPriceRichText } from "@/lib/santeh/price";
import { ANCHOR_PATTERN } from "@/payload/blocks/_section";
import { lexicalToPlainText } from "@/payload/utils/lexical-text";
import type { Page, Snippet } from "@/payload-types";
import { seed } from "./santeh";
import type { SeedContext } from "../context";
import type { SeedImage } from "../seed-media";

/** The slice imports `../context`, which loads the Payload config: replaced by a recorder. */
const upsert = vi.hoisted(() => vi.fn());
vi.mock("../context", () => ({
  SEED_REQUEST_CONTEXT: { disableRevalidate: true },
  upsertByPath: upsert,
}));

/** Seed photos: an id per `group/file` (no Payload, no file reads). */
const images = vi.hoisted(() => new Map<string, unknown>());
vi.mock("../seed-media", () => ({
  ensureSeedImage: (_ctx: unknown, image: { group: string; file: string }) => {
    const id = `media:${image.group}/${image.file}`;
    images.set(id, image);
    return Promise.resolve(id);
  },
}));

type LayoutBlock = NonNullable<Page["layout"]>[number];
type BlockOf<T extends LayoutBlock["blockType"]> = Extract<LayoutBlock, { blockType: T }>;
type SnippetItem = NonNullable<Snippet["items"]>[number];

const ROOT = path.resolve(import.meta.dirname, "../../..");
const DRAFT_FILE = path.join(ROOT, "docs/inex/drafts/santeh-hpl-draft.md");
const MEDIA_DIR = path.join(ROOT, "src/seed/media/santeh");
const IMAGE_COUNT = 22;

const SAMPLES: SnippetItem = { id: "samples-id", key: "samples", title: "Образцы" };
const CUSTOM: SnippetItem = { id: "custom-id", key: "custom", usageNote: "x" };

const findGlobal = vi.fn();
const updateGlobal = vi.fn();

async function runSeed(items: SnippetItem[] | null, force = false): Promise<void> {
  findGlobal.mockReset().mockResolvedValue({ items });
  updateGlobal.mockReset();
  upsert
    .mockReset()
    .mockImplementation((_ctx: unknown, _collection: string, docPath: string) =>
      Promise.resolve({ doc: { id: `id:${docPath}` }, action: "created" })
    );
  await seed({
    payload: { findGlobal, updateGlobal } as unknown as SeedContext["payload"],
    log: () => {},
    force,
    options: { minimal: false },
  });
}

const writtenItems = (): SnippetItem[] =>
  (updateGlobal.mock.calls[0]?.[0] as { data: { items: SnippetItem[] } }).data.items;

const pages = new Map<string, Page>();
let snippets: SnippetItem[] = [];

beforeAll(async () => {
  await runSeed([SAMPLES]);
  for (const call of upsert.mock.calls) pages.set(call[2] as string, call[3] as Page);
  snippets = writtenItems();
});

function pageOf(docPath: string): Page {
  const page = pages.get(docPath);
  if (!page) throw new Error(`${docPath}: страница не создана`);
  return page;
}

const layoutOf = (docPath: string): LayoutBlock[] => pageOf(docPath).layout ?? [];
const anchorOf = (block: LayoutBlock) => ("anchorId" in block ? block.anchorId : null) ?? "";

function blockOf<T extends LayoutBlock["blockType"]>(
  docPath: string,
  blockType: T,
  anchorId = ""
): BlockOf<T> {
  const block = layoutOf(docPath).find(
    (candidate) => candidate.blockType === blockType && anchorOf(candidate) === anchorId
  );
  if (!block) throw new Error(`${docPath}: нет блока ${blockType}#${anchorId}`);
  return block as BlockOf<T>;
}

function priceOf(key: string) {
  const price = resolvePrice(snippets.find((item) => item.key === key));
  if (!price) throw new Error(`${key}: нет цены`);
  return price;
}

/** Number of table rows or of block items. */
function countOf(block: LayoutBlock): number | null {
  if (block.blockType === "table") return block.table?.rows?.length ?? 0;
  if (block.blockType === "cards" || block.blockType === "steps" || block.blockType === "faq") {
    return block.items?.length ?? 0;
  }
  return null;
}

function describeBlock(block: LayoutBlock): string {
  const count = countOf(block);
  return `${block.blockType}#${anchorOf(block)}${count === null ? "" : `(${count})`}`;
}

function stringsOf(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value !== "object" || value === null) return [];
  return Object.values(value).flatMap(stringsOf);
}

const EXPECTED_LAYOUT: Record<string, string[]> = {
  [SANTEH_PATH]: [
    "hero#",
    "cards#types(5)",
    "cards#objects(12)",
    "cards#material(5)",
    "callout#limits",
    "table#compare(6)",
    "table#nodes(6)",
    "cards#node-photos(2)",
    "table#sizes(5)",
    "cards#layouts(5)",
    "cta#price",
    "steps#steps(6)",
    "callout#prepare",
    "cards#why(1)",
    "faq#(6)",
    "form#",
  ],
  [SANTEH_SHOWER_PATH]: [
    "hero#",
    "cards#types(4)",
    "cards#material(1)",
    "table#nodes(5)",
    "table#sizes(4)",
    "table#glass(3)",
    "cta#send",
    "faq#(4)",
    "form#",
  ],
};
const PATHS = Object.keys(EXPECTED_LAYOUT);
const COMMENT_LABELS: Record<string, string> = {
  [SANTEH_PATH]: "Число кабин, город, пожелания",
  [SANTEH_SHOWER_PATH]: "Число душевых мест, город, пожелания",
};

const formParams = (docPath: string, title: string) => ({
  label: `HPL: ${title}`,
  title,
  source: docPath,
  commentLabel: COMMENT_LABELS[docPath],
  kpNote: "КП за 2–3 рабочих дня.",
});

describe.each(PATHS)("page %s", (docPath) => {
  it("has the blocks of the contract, with valid unique anchors", () => {
    expect(layoutOf(docPath).map(describeBlock)).toEqual(EXPECTED_LAYOUT[docPath]);
    const anchors = layoutOf(docPath).map(anchorOf).filter(Boolean);
    expect(new Set(anchors).size).toBe(anchors.length);
    for (const anchor of anchors) expect(anchor).toMatch(ANCHOR_PATTERN);
  });

  it("is published, without the «Условия» and quiz sections", () => {
    expect(pageOf(docPath)).toMatchObject({
      _status: "published",
      template: "generic",
      hideConditions: true,
      hideQuizCta: true,
    });
  });

  it("hero: two form buttons, never the quiz", () => {
    const hero = blockOf(docPath, "hero");
    expect(hero).toMatchObject({ variant: "ctHero", showTerms: false });
    const button = { kind: "form", formKey: "drawing" };
    expect(hero.buttons).toEqual([
      {
        ...button,
        label: "Рассчитать стоимость",
        variant: "primary",
        icon: "calculator",
        formParams: formParams(docPath, "Рассчитать стоимость"),
      },
      {
        ...button,
        label: "Отправить чертёж",
        variant: "secondary",
        icon: "file-text",
        formParams: formParams(docPath, "Отправить чертёж"),
      },
    ]);
  });

  it("form: the drawing form with the same parameters", () => {
    const form = blockOf(docPath, "form");
    expect(form).toMatchObject({
      formKey: "drawing",
      submitLabel: "Получить расчёт",
      params: formParams(docPath, "Получить расчёт"),
    });
    expect(form.heading).toMatch(/\S/);
    expect(form.sub).toMatch(/\S/);
  });

  // Publishing runs Payload's validation; here the structure is checked without a database.
  it("tables: labelled columns, a filled cell per column", () => {
    for (const block of layoutOf(docPath)) {
      if (block.blockType !== "table") continue;
      const columns = block.table?.columns ?? [];
      expect(block.heading).toMatch(/\S/);
      expect(columns.length).toBeGreaterThanOrEqual(2);
      for (const column of columns) expect(column.label).toMatch(/\S/);
      for (const row of block.table?.rows ?? []) {
        expect(row.cells).toHaveLength(columns.length);
        for (const cell of row.cells ?? []) expect(cell.value).toMatch(/\S/);
      }
    }
  });

  it("cards, steps, texts and questions are filled", () => {
    for (const block of layoutOf(docPath)) {
      if (block.blockType === "cards" || block.blockType === "steps") {
        for (const item of block.items ?? []) expect(item.title).toMatch(/\S/);
      }
      if (block.blockType === "cta" || block.blockType === "callout") {
        expect(block.heading).toMatch(/\S/);
        expect(block.title).toBeUndefined();
        expect(block.body && lexicalToPlainText(block.body)).toMatch(/\S/);
      }
    }
    const faq = blockOf(docPath, "faq");
    expect(faq).toMatchObject({ mode: "inline", heading: "Вопросы и ответы" });
    for (const item of faq.items ?? []) {
      expect(item.question).toMatch(/\S/);
      expect(lexicalToPlainText(item.answer)).toMatch(/\S/);
    }
  });

  it("no editorial marks, stop words or literal prices", () => {
    const text = stringsOf(pageOf(docPath)).join("\n");
    expect(text).not.toMatch(/⟨|⟩|\[уточнить|\[сверить|До публикации/);
    expect(text).not.toMatch(/20\s?800|22\s?500|30\.11\.2026/u);
    expect(checkStopWords(text)).toEqual([]);
  });

  it("the price is a token, whole in one text node", () => {
    expect(pageOf(docPath).seo?.description).toContain(`От ${PRICE_TOKEN}.`);
    const answer = blockOf(docPath, "faq").items?.[0]?.answer;
    if (!answer) throw new Error("нет ответа о цене");
    expect(lexicalToPlainText(answer)).toMatch(`От ${PRICE_TOKEN}. ${CAPTION_TOKEN}`);
    // `null` would mean a token split between text nodes.
    expect(withPriceRichText(answer, priceOf(SANTEH_PRICE_KEYS.main))).not.toBeNull();
  });
});

describe("page details", () => {
  it("slugs, hierarchy and breadcrumb labels", () => {
    expect(pageOf(SANTEH_PATH)).toMatchObject({
      slug: "santehnicheskie-peregorodki",
      parent: null,
      breadcrumbLabel: "Сантехнические перегородки из HPL",
    });
    expect(pageOf(SANTEH_SHOWER_PATH)).toMatchObject({
      slug: "dushevye",
      parent: `id:${SANTEH_PATH}`,
      breadcrumbLabel: "Душевые",
    });
  });

  it("only the shower card links, to the shower page", () => {
    const links = PATHS.flatMap(layoutOf).flatMap((block) =>
      block.blockType === "cards"
        ? (block.items ?? []).flatMap(({ title, link }) => (link ? [{ title, link }] : []))
        : []
    );
    expect(links).toEqual([
      {
        title: "Душевые перегородки",
        link: { type: "custom", url: SANTEH_SHOWER_PATH, label: "Душевые перегородки из HPL" },
      },
    ]);
  });

  it("images by block, in the order of the copy", () => {
    const names = (docPath: string, anchorId: string) =>
      (blockOf(docPath, "cards", anchorId).items ?? []).map((item) =>
        typeof item.image === "string" ? path.basename(item.image, ".webp") : null
      );
    expect(blockOf(SANTEH_PATH, "hero").image).toBe("media:santeh/hero-main.webp");
    expect(blockOf(SANTEH_SHOWER_PATH, "hero").image).toBe("media:santeh/hero-shower.webp");
    expect(names(SANTEH_PATH, "types")).toEqual(
      ["toilet", "shower", "urinal", "kids", "mgn"].map((name) => `type-${name}`)
    );
    const objects =
      "school kindergarten sport office mall hospital admin industry cafe bc university azs";
    expect(names(SANTEH_PATH, "objects")).toEqual(objects.split(" ").map((name) => `obj-${name}`));
    expect(names(SANTEH_PATH, "node-photos")).toEqual(["node-lock", "node-leg"]);
    expect(names(SANTEH_PATH, "why")).toEqual(["node-workshop"]);
    expect(names(SANTEH_SHOWER_PATH, "material")).toEqual(["type-shower"]);
    const withoutImages = [
      ...["material", "layouts"].flatMap((anchor) => names(SANTEH_PATH, anchor)),
      ...names(SANTEH_SHOWER_PATH, "types"),
    ];
    expect(withoutImages.filter((name) => name !== null)).toEqual([]);
  });

  it("every image file is used, temporary and described", () => {
    const used = [...images.values()] as SeedImage[];
    expect(used).toHaveLength(IMAGE_COUNT);
    expect(used.map((image) => image.file).sort()).toEqual(readdirSync(MEDIA_DIR).sort());
    for (const image of used) {
      expect(image).toMatchObject({ group: "santeh", temporary: true });
      expect(image.alt).toMatch(/\S/);
      expect(image.alt).not.toMatch(/наш/iu);
    }
  });

  it("table texts sit in the fields the templates read", () => {
    const sizes = blockOf(SANTEH_PATH, "table", "sizes");
    expect(sizes.sub).toMatch(/^Размеры считаем/);
    expect(sizes.table?.footnote).toMatch(/^Три кабины/);
    expect(blockOf(SANTEH_SHOWER_PATH, "table", "glass").table?.footnote).toMatch(/^Для ванных/);
    expect(blockOf(SANTEH_PATH, "cards", "material").sub).toMatch(/^HPL — /);
    for (const docPath of PATHS) {
      const { table } = blockOf(docPath, "table", "nodes");
      expect(table?.columns?.map((column) => column.label)).toEqual(["Узел", "Решение"]);
    }
  });
});

describe("copy", () => {
  /** Markdown → plain text: marks, emphasis and table pipes removed, whitespace collapsed. */
  const normalize = (text: string) =>
    text
      .replace(/\s*⟨\?⟩/g, "")
      .replace(/\*\*/g, "")
      .replace(/\|/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  /** Copy of the task, not of the draft: the form button, photo captions and node columns. */
  const NOT_IN_DRAFT = new Set(["Получить расчёт", "Замок", "Опора", "Узел", "Решение"]);

  /** Wording of the approved mockup instead of the draft's. */
  const MOCKUP_COPY = new Set(["Комплект на объект, маркировка деталей по кабинам."]);

  /** The mockup capitalises texts that follow «Title — » in the draft. */
  const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

  const plain = (state: { root: object } | null | undefined) =>
    state ? lexicalToPlainText(state) : "";

  /** Visible strings of a block, section heading and sub included. */
  function copyOf(block: LayoutBlock): string[] {
    const section = "heading" in block ? [block.heading ?? "", block.sub ?? ""] : [];
    switch (block.blockType) {
      case "hero":
        return [plain(block.lead), ...(block.buttons ?? []).map((button) => button.label)];
      case "cards":
      case "steps":
        return [...section, ...(block.items ?? []).flatMap((i) => [i.title, i.text ?? ""])];
      case "callout":
      case "cta":
        return [...section, plain(block.body)];
      case "table":
        return [
          ...section,
          ...(block.table?.columns ?? []).map((column) => column.label),
          ...(block.table?.rows ?? []).flatMap((r) => (r.cells ?? []).map((c) => c.value ?? "")),
          block.table?.footnote ?? "",
        ];
      case "faq":
        return [
          ...section,
          ...(block.items ?? []).flatMap((item) => [item.question, plain(item.answer)]),
        ];
      case "form":
        return [...section, block.submitLabel ?? ""];
      default:
        throw new Error(`блок без проверки текста: ${block.blockType}`);
    }
  }

  it("texts are capitalised as in the mockups", () => {
    const texts = (docPath: string, type: "cards" | "steps", anchorId: string) =>
      (blockOf(docPath, type, anchorId).items ?? []).map((item) => item.text ?? "");
    const objects = texts(SANTEH_PATH, "cards", "objects");
    const nodes = blockOf(SANTEH_SHOWER_PATH, "table", "nodes").table?.rows ?? [];
    for (const text of [
      ...objects,
      ...texts(SANTEH_PATH, "steps", "steps"),
      ...texts(SANTEH_SHOWER_PATH, "cards", "types"),
      ...nodes.map((row) => row.cells?.[1]?.value ?? ""),
    ]) {
      expect(text).toMatch(/^[\p{Lu}\d]/u);
    }
    for (const text of objects) expect(text).not.toMatch(/\.$/);
    for (const text of [
      ...texts(SANTEH_PATH, "cards", "layouts"),
      plain(blockOf(SANTEH_PATH, "callout", "prepare").body),
    ]) {
      expect(text).toMatch(/^\p{Ll}/u);
    }
  });

  it.skipIf(!existsSync(DRAFT_FILE)).each([
    ["main", SANTEH_PATH, SANTEH_PRICE_KEYS.main],
    ["shower", SANTEH_SHOWER_PATH, SANTEH_PRICE_KEYS.shower],
  ] as const)("%s is verbatim from the approved draft", (name, docPath, priceKey) => {
    const source = readFileSync(DRAFT_FILE, "utf8");
    const section = new RegExp(`<!-- PAGE:${name} -->([\\s\\S]*?)<!-- /PAGE -->`).exec(source)?.[1];
    if (!section) throw new Error(`${name}: нет раздела в черновике`);
    // The path after the section name becomes a link in the template.
    const draft = normalize(section).replace(" (`/dushevye-peregorodki/`)", "");
    const price = priceOf(priceKey);
    const resolved = (text: string) =>
      normalize(
        text.replaceAll(PRICE_TOKEN, price.amount).replaceAll(CAPTION_TOKEN, price.caption)
      );

    const { seo, breadcrumbLabel } = pageOf(docPath);
    const missing = [
      ...layoutOf(docPath).flatMap(copyOf),
      ...[seo?.h1, seo?.title, seo?.description, breadcrumbLabel].map((text) => text ?? ""),
      price.label,
      price.caption,
      price.included,
    ]
      .map(resolved)
      .filter((text) => text !== "" && !NOT_IN_DRAFT.has(text) && !MOCKUP_COPY.has(text))
      .filter((text) => !draft.includes(text) && !draft.includes(lowerFirst(text)));
    expect(missing).toEqual([]);
  });
});

describe("price snippets", () => {
  it.each([
    [SANTEH_PRICE_KEYS.main, "20 800 ₽/м²"],
    [SANTEH_PRICE_KEYS.shower, "22 500 ₽/м²"],
  ])("%s resolves to the price and its caption, without the «included» part", (key, amount) => {
    expect(priceOf(key)).toEqual({
      label: `от ${amount}`,
      amount,
      caption: "Ориентировочная цена на 30.11.2026, цена в договоре фиксируется.",
      included: "",
    });
    expect(snippets.find((item) => item.key === key)?.usageNote).toBe(
      "Цена раздела HPL: меняется только здесь"
    );
  });

  it("appends only the missing keys and keeps existing items unchanged", async () => {
    const edited: SnippetItem = { id: "main-id", key: SANTEH_PRICE_KEYS.main, title: "от 1 ₽/м²" };
    await runSeed([SAMPLES, edited, CUSTOM], true);
    expect(writtenItems().slice(0, 3)).toEqual([SAMPLES, edited, CUSTOM]);
    expect(writtenItems().map((item) => item.key)).toEqual([
      "samples",
      SANTEH_PRICE_KEYS.main,
      "custom",
      SANTEH_PRICE_KEYS.shower,
    ]);
    expect(updateGlobal).toHaveBeenCalledTimes(1);
    expect(updateGlobal.mock.calls[0]?.[0]).toMatchObject({
      slug: "snippets",
      context: { disableRevalidate: true },
    });
  });

  it("writes nothing when both keys exist, even with --force", async () => {
    const existing = Object.values(SANTEH_PRICE_KEYS).map((key): SnippetItem => ({ id: key, key }));
    await runSeed([SAMPLES, ...existing], true);
    expect(updateGlobal).not.toHaveBeenCalled();
  });

  it.each([
    ["no items", null],
    ["an empty list", []],
    ["no «samples»", [CUSTOM]],
  ])("stops before any write: %s", async (_label, items) => {
    await expect(runSeed(items)).rejects.toThrow("сначала --only=globals");
    expect(updateGlobal).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
  });
});

describe("publication", () => {
  it("no unknown value «[…]» on the pages or in the snippets", () => {
    const published = [...pages.values(), ...snippets].flatMap(stringsOf).join("\n");
    expect(published).not.toMatch(/\[\s*(?:…|\.{3})\s*\]/u);
  });
});

describe("documents", () => {
  it.each([false, true])("never overwrite an existing page (force: %s)", async (force) => {
    await runSeed([SAMPLES], force);
    expect(upsert.mock.calls.map((call) => [call[1], call[2], call[4]])).toEqual(
      PATHS.map((docPath) => ["pages", docPath, { overwrite: false }])
    );
  });
});
