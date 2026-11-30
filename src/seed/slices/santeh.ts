import { SANTEH_ANCHORS as A } from "@/lib/santeh/contract";
import type {
  CalloutBlock,
  CardsBlock,
  CtaBlock,
  FaqBlock,
  FormBlock,
  HeroBlock,
  Page,
  StepsBlock,
  TableBlock,
} from "@/payload-types";
import {
  SANTEH_MAIN,
  SANTEH_SHOWER,
  SANTEH_SNIPPETS,
  type SantehCard,
  type SantehImage,
  type SantehPageEntry,
  type SantehTable,
  type SantehText,
} from "../content/santeh";
import { SEED_REQUEST_CONTEXT, upsertByPath } from "../context";
import { paragraphs } from "../lexical";
import { ensureSeedImage } from "../seed-media";
import type { SeedContext } from "../context";

/**
 * Seed slice «santeh-hpl»: `/santehnicheskie-peregorodki/` and its child `dushevye/` (HPL
 * partitions). Fixed-path routes place the blocks by `blockType` + `anchorId` (`SANTEH_ANCHORS`).
 *
 * Both documents are created once, published (the user's decision of 30.11.2026). Existing
 * documents are never overwritten, not even with `--force`, so a re-run cannot undo edits or
 * publish a page an editor has unpublished.
 */

type HeroButton = NonNullable<HeroBlock["buttons"]>[number];
type LayoutBlock = NonNullable<Page["layout"]>[number];
type PageData = Omit<Page, "id" | "createdAt" | "updatedAt" | "path">;

const MEDIA_GROUP = "santeh";
const KP_NOTE = "КП за 2–3 рабочих дня.";
const SUBMIT_LABEL = "Получить расчёт";
/** Snippet of the globals seed; its absence means that seed has not run yet. */
const BASE_SNIPPET_KEY = "samples";

const image = (ctx: SeedContext, { name, alt }: SantehImage): Promise<string> =>
  ensureSeedImage(ctx, { group: MEDIA_GROUP, file: `${name}.webp`, alt, temporary: true });

/** `label` is the lead source the manager sees, `title` is the dialog heading. */
const formParams = (page: SantehPageEntry, title: string) => ({
  label: `HPL: ${title}`,
  title,
  source: page.path,
  commentLabel: page.commentLabel,
  kpNote: KP_NOTE,
});

const formButton = (
  page: SantehPageEntry,
  label: string,
  variant: "primary" | "secondary",
  icon: string
): HeroButton => ({
  label,
  kind: "form",
  formKey: "drawing",
  variant,
  icon,
  formParams: formParams(page, label),
});

const hero = async (ctx: SeedContext, page: SantehPageEntry): Promise<HeroBlock> => ({
  blockType: "hero",
  variant: "ctHero",
  lead: paragraphs(page.lead),
  buttons: [
    formButton(page, "Рассчитать стоимость", "primary", "calculator"),
    formButton(page, "Отправить чертёж", "secondary", "file-text"),
  ],
  showTerms: false,
  image: await image(ctx, page.heroImage),
});

async function cards(
  ctx: SeedContext,
  anchorId: string,
  items: readonly SantehCard[],
  section: { heading?: string; sub?: string } = {}
): Promise<CardsBlock> {
  const { heading, sub } = section;
  const cardItems: NonNullable<CardsBlock["items"]> = [];
  for (const item of items) {
    cardItems.push({
      title: item.title,
      ...(item.text ? { text: item.text } : {}),
      ...(item.link ? { link: { type: "custom" as const, ...item.link } } : {}),
      ...(item.image ? { image: await image(ctx, item.image) } : {}),
    });
  }
  return {
    blockType: "cards",
    anchorId,
    ...(heading ? { heading } : {}),
    ...(sub ? { sub } : {}),
    layout: "g3",
    items: cardItems,
  };
}

const table = (
  anchorId: string,
  { heading, sub, columns, rows, footnote }: SantehTable,
  role: "parameters" | "comparison" = "parameters"
): TableBlock => ({
  blockType: "table",
  anchorId,
  heading,
  ...(sub ? { sub } : {}),
  table: {
    role,
    mobileMode: "cards",
    columns: columns.map((label) => ({ label })),
    rows: rows.map((cells) => ({ cells: cells.map((value) => ({ value })) })),
    ...(footnote ? { footnote } : {}),
  },
});

const callout = (
  anchorId: string,
  { heading, text }: SantehText,
  tone: "warning" | "info",
  icon: string
): CalloutBlock => ({
  blockType: "callout",
  anchorId,
  heading,
  tone,
  icon,
  body: paragraphs(text),
});

const cta = (anchorId: string, { heading, text }: SantehText): CtaBlock => ({
  blockType: "cta",
  anchorId,
  heading,
  variant: "banner",
  tone: "primaryDark",
  body: paragraphs(text),
});

const faq = (page: SantehPageEntry): FaqBlock => ({
  blockType: "faq",
  heading: "Вопросы и ответы",
  mode: "inline",
  items: page.faq.map(({ question, answer }) => ({ question, answer: paragraphs(answer) })),
});

const form = (page: SantehPageEntry): FormBlock => ({
  blockType: "form",
  formKey: "drawing",
  variant: "page",
  heading: page.form.heading,
  sub: page.form.sub,
  submitLabel: SUBMIT_LABEL,
  params: formParams(page, SUBMIT_LABEL),
});

function pageData(page: SantehPageEntry, parent: string | null, layout: LayoutBlock[]): PageData {
  return {
    title: page.seo.h1,
    slug: page.slug,
    template: "generic",
    breadcrumbLabel: page.breadcrumbLabel,
    parent,
    _status: "published",
    seo: { ...page.seo, noindex: false },
    // The routes show their own terms and close with their own form panel.
    hideConditions: true,
    hideQuizCta: true,
    layout,
  };
}

async function mainLayout(ctx: SeedContext): Promise<LayoutBlock[]> {
  const m = SANTEH_MAIN;
  const steps: StepsBlock = {
    blockType: "steps",
    anchorId: A.steps,
    heading: m.steps.heading,
    variant: "horizontal",
    items: m.steps.items.map((item) => ({ ...item })),
  };
  return [
    await hero(ctx, m.page),
    await cards(ctx, A.types, m.types.items, m.types),
    await cards(ctx, A.objects, m.objects.items, m.objects),
    await cards(ctx, A.material, m.material.items, m.material),
    callout(A.limits, m.limits, "warning", "triangle-alert"),
    table(A.compare, m.compare, "comparison"),
    table(A.nodes, m.nodes),
    await cards(ctx, A.nodePhotos, m.nodePhotos),
    table(A.sizes, m.sizes),
    await cards(ctx, A.layouts, m.layouts.items, m.layouts),
    cta(A.price, m.price),
    steps,
    callout(A.prepare, m.prepare, "info", "info"),
    await cards(ctx, A.why, [m.why]),
    faq(m.page),
    form(m.page),
  ];
}

async function showerLayout(ctx: SeedContext): Promise<LayoutBlock[]> {
  const s = SANTEH_SHOWER;
  return [
    await hero(ctx, s.page),
    await cards(ctx, A.types, s.types.items, s.types),
    await cards(ctx, A.material, [s.material]),
    table(A.nodes, s.nodes),
    table(A.sizes, s.sizes),
    table(A.glass, s.glass, "comparison"),
    cta(A.send, s.send),
    faq(s.page),
    form(s.page),
  ];
}

/**
 * Appends the missing price snippets. Not `upsertGlobal`: it would either skip the global or
 * replace the whole array, and the stored items (with their ids) belong to the editors.
 */
async function appendPriceSnippets({ payload, log }: SeedContext): Promise<void> {
  const stored = await payload.findGlobal({ slug: "snippets", depth: 0, overrideAccess: true });
  const items = stored.items ?? [];
  const keys = new Set(items.map((item) => item.key));
  if (!keys.has(BASE_SNIPPET_KEY)) {
    throw new Error(`global snippets: нет ключа ${BASE_SNIPPET_KEY}, сначала --only=globals`);
  }
  const missing = SANTEH_SNIPPETS.filter(({ key }) => !keys.has(key));
  if (missing.length === 0) {
    log("global snippets: цены HPL есть, пропуск");
    return;
  }
  const added = missing.map((item) => ({ ...item, content: paragraphs(...item.content) }));
  await payload.updateGlobal({
    slug: "snippets",
    data: { items: [...items, ...added] },
    depth: 0,
    overrideAccess: true,
    context: SEED_REQUEST_CONTEXT,
  });
  log(`global snippets: добавлены ${missing.map(({ key }) => key).join(", ")}`);
}

/** `overwrite: false` is explicit: the default is `ctx.force`. */
const CREATE_ONLY = { overwrite: false } as const;

export async function seed(ctx: SeedContext): Promise<void> {
  await appendPriceSnippets(ctx);

  const { page: main } = SANTEH_MAIN;
  const mainData = pageData(main, null, await mainLayout(ctx));
  const { doc } = await upsertByPath(ctx, "pages", main.path, mainData, CREATE_ONLY);

  const { page: shower } = SANTEH_SHOWER;
  const showerData = pageData(shower, doc.id, await showerLayout(ctx));
  await upsertByPath(ctx, "pages", shower.path, showerData, CREATE_ONLY);
}
