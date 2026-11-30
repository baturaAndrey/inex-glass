import { RenderBlocks } from "@/components/blocks/render-blocks";
import { blockPicker, SectionsStack } from "@/components/engineering/layout";
import { NotFoundResponse } from "@/components/page/not-found-response";
import { pageBlockContext } from "@/components/page/page-context";
import { PageShell } from "@/components/page/page-shell";
import { CreamBlock } from "@/components/zak-hub/zak-info";
import { getPlaceholderContext } from "@/lib/cms/globals";
import { getPageByPath, redirectIfExists } from "@/lib/cms/queries";
import { SANTEH_ANCHORS, SANTEH_PRICE_KEYS, SANTEH_SHOWER_PATH } from "@/lib/santeh/contract";
import { getSantehPrice } from "@/lib/santeh/get-price";
import { resolveSeoText } from "@/lib/seo/metadata";
import { withExplicitBackgrounds } from "@/lib/service/page-compose";
import {
  DarkPanel,
  SantehFaq,
  SantehForm,
  SantehHero,
  ShowerMaterial,
  ShowerTypes,
  SizesAndGlass,
} from "./sections";

/**
 * `/santehnicheskie-peregorodki/dushevye/` (Paper mockup `2560_santeh-hpl_dushevye`,
 * 2026-11-30). Same rules as the main HPL page (`./santeh-page.tsx`).
 */

const COMMENT_LABEL = "Число душевых мест, город, пожелания";

const IDS = {
  types: "santeh-shower-types-title",
  material: "santeh-shower-material-title",
  nodes: "santeh-shower-nodes-title",
  sizes: "santeh-shower-sizes-title",
  glass: "santeh-shower-glass-title",
  send: "santeh-shower-send-title",
  faq: "santeh-shower-faq-title",
  form: "santeh-shower-form-title",
} as const;

export async function SantehShowerPage() {
  const page = await getPageByPath(SANTEH_SHOWER_PATH);
  if (!page) {
    await redirectIfExists(SANTEH_SHOWER_PATH);
    return <NotFoundResponse />;
  }
  const [ctx, price] = await Promise.all([
    getPlaceholderContext(),
    getSantehPrice(SANTEH_PRICE_KEYS.shower),
  ]);
  const blockPage = pageBlockContext(page, SANTEH_SHOWER_PATH, ctx);
  const label = resolveSeoText(page.breadcrumbLabel || page.title, ctx);
  const { pick, rest } = blockPicker(page.layout ?? []);

  const hero = pick("hero");
  const types = pick("cards", SANTEH_ANCHORS.types);
  const material = pick("cards", SANTEH_ANCHORS.material);
  const nodes = pick("table", SANTEH_ANCHORS.nodes);
  const sizes = pick("table", SANTEH_ANCHORS.sizes);
  const glass = pick("table", SANTEH_ANCHORS.glass);
  const send = pick("cta", SANTEH_ANCHORS.send);
  const faq = pick("faq");
  const form = pick("form");
  // A second FAQ block would add a second FAQPage JSON-LD (`RenderBlocks` emits its own).
  const others = rest().filter((block) => block.blockType !== "faq");

  return (
    <PageShell
      path={SANTEH_SHOWER_PATH}
      breadcrumbLabel={label}
      showConditions={false}
      quiz={false}
    >
      <SantehHero hero={hero} price={price} ctx={ctx} page={blockPage} />

      <div className="pt-16 max-md:pt-12 max-sm:pt-8">
        <SectionsStack>
          <ShowerTypes block={types} ctx={ctx} headingId={IDS.types} />
          <ShowerMaterial
            material={material}
            nodes={nodes}
            ctx={ctx}
            materialId={IDS.material}
            nodesId={IDS.nodes}
          />
          <SizesAndGlass
            sizes={sizes}
            glass={glass}
            ctx={ctx}
            sizesId={IDS.sizes}
            glassId={IDS.glass}
          />
          <DarkPanel block={send} price={price} ctx={ctx} page={blockPage} headingId={IDS.send} />
          <SantehFaq block={faq} price={price} ctx={ctx} page={blockPage} headingId={IDS.faq} />
        </SectionsStack>
      </div>

      {others.length > 0 ? (
        <RenderBlocks blocks={withExplicitBackgrounds(others)} ctx={ctx} page={blockPage} />
      ) : null}

      <CreamBlock>
        <SantehForm
          block={form}
          path={SANTEH_SHOWER_PATH}
          ctx={ctx}
          headingId={IDS.form}
          commentLabel={COMMENT_LABEL}
        />
      </CreamBlock>
    </PageShell>
  );
}
