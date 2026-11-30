import { RenderBlocks } from "@/components/blocks/render-blocks";
import { blockPicker, SectionsStack } from "@/components/engineering/layout";
import { NotFoundResponse } from "@/components/page/not-found-response";
import { pageBlockContext } from "@/components/page/page-context";
import { PageShell } from "@/components/page/page-shell";
import { CreamBlock } from "@/components/zak-hub/zak-info";
import { getPlaceholderContext } from "@/lib/cms/globals";
import { getPageByPath, redirectIfExists } from "@/lib/cms/queries";
import { SANTEH_ANCHORS, SANTEH_PATH, SANTEH_PRICE_KEYS } from "@/lib/santeh/contract";
import { getSantehPrice } from "@/lib/santeh/get-price";
import { resolveSeoText } from "@/lib/seo/metadata";
import { withExplicitBackgrounds } from "@/lib/service/page-compose";
import {
  DarkPanel,
  MaterialCompare,
  MaterialSection,
  NodesSection,
  ObjectGrid,
  SantehFaq,
  SantehForm,
  SantehHero,
  SizesAndLayouts,
  StepsSection,
  TypeCards,
  WhyAndDocs,
} from "./sections";

/**
 * `/santehnicheskie-peregorodki/` (Paper mockup `2560_santeh-hpl`, 2026-11-30). The `pages`
 * document supplies the copy, the `snippets` global the price; blocks are placed by `anchorId`
 * (`SANTEH_ANCHORS`), an absent one is skipped.
 */

const COMMENT_LABEL = "Число кабин, город, пожелания";

const IDS = {
  types: "santeh-types-title",
  objects: "santeh-objects-title",
  material: "santeh-material-title",
  compare: "santeh-compare-title",
  nodes: "santeh-nodes-title",
  sizes: "santeh-sizes-title",
  layouts: "santeh-layouts-title",
  price: "santeh-price-title",
  steps: "santeh-steps-title",
  why: "santeh-why-title",
  docs: "santeh-docs-title",
  faq: "santeh-faq-title",
  form: "santeh-form-title",
} as const;

export async function SantehPage() {
  const page = await getPageByPath(SANTEH_PATH);
  if (!page) {
    await redirectIfExists(SANTEH_PATH);
    return <NotFoundResponse />;
  }
  const [ctx, price] = await Promise.all([
    getPlaceholderContext(),
    getSantehPrice(SANTEH_PRICE_KEYS.main),
  ]);
  const blockPage = pageBlockContext(page, SANTEH_PATH, ctx);
  const label = resolveSeoText(page.breadcrumbLabel || page.title, ctx);
  const { pick, rest } = blockPicker(page.layout ?? []);

  const hero = pick("hero");
  const types = pick("cards", SANTEH_ANCHORS.types);
  const objects = pick("cards", SANTEH_ANCHORS.objects);
  const material = pick("cards", SANTEH_ANCHORS.material);
  const limits = pick("callout", SANTEH_ANCHORS.limits);
  const compare = pick("table", SANTEH_ANCHORS.compare);
  const nodes = pick("table", SANTEH_ANCHORS.nodes);
  const nodePhotos = pick("cards", SANTEH_ANCHORS.nodePhotos);
  const sizes = pick("table", SANTEH_ANCHORS.sizes);
  const layouts = pick("cards", SANTEH_ANCHORS.layouts);
  const priceBlock = pick("cta", SANTEH_ANCHORS.price);
  const steps = pick("steps", SANTEH_ANCHORS.steps);
  const prepare = pick("callout", SANTEH_ANCHORS.prepare);
  const why = pick("cards", SANTEH_ANCHORS.why);
  const docs = pick("cards", SANTEH_ANCHORS.docs);
  const faq = pick("faq");
  const form = pick("form");
  // A second FAQ block would add a second FAQPage JSON-LD (`RenderBlocks` emits its own).
  const others = rest().filter((block) => block.blockType !== "faq");

  return (
    <PageShell path={SANTEH_PATH} breadcrumbLabel={label} showConditions={false} quiz={false}>
      <SantehHero hero={hero} price={price} ctx={ctx} page={blockPage} />

      <div className="pt-16 max-md:pt-12 max-sm:pt-8">
        <SectionsStack>
          <TypeCards block={types} ctx={ctx} headingId={IDS.types} />
          <ObjectGrid block={objects} ctx={ctx} headingId={IDS.objects} />
          <MaterialSection block={material} limits={limits} ctx={ctx} headingId={IDS.material} />
          <MaterialCompare block={compare} ctx={ctx} headingId={IDS.compare} />
          <NodesSection block={nodes} photos={nodePhotos} ctx={ctx} headingId={IDS.nodes} />
          <SizesAndLayouts
            sizes={sizes}
            layouts={layouts}
            ctx={ctx}
            sizesId={IDS.sizes}
            layoutsId={IDS.layouts}
          />
          <DarkPanel
            block={priceBlock}
            price={price}
            ctx={ctx}
            page={blockPage}
            headingId={IDS.price}
            showPrice
          />
          <StepsSection block={steps} prepare={prepare} ctx={ctx} headingId={IDS.steps} />
          <WhyAndDocs why={why} docs={docs} ctx={ctx} whyId={IDS.why} docsId={IDS.docs} />
          <SantehFaq block={faq} price={price} ctx={ctx} page={blockPage} headingId={IDS.faq} />
        </SectionsStack>
      </div>

      {others.length > 0 ? (
        <RenderBlocks blocks={withExplicitBackgrounds(others)} ctx={ctx} page={blockPage} />
      ) : null}

      <CreamBlock>
        <SantehForm
          block={form}
          path={SANTEH_PATH}
          ctx={ctx}
          headingId={IDS.form}
          commentLabel={COMMENT_LABEL}
        />
      </CreamBlock>
    </PageShell>
  );
}
