import type { ReactNode } from "react";
import { CtaButtons } from "@/components/blocks/cta-buttons";
import { faqBlockItems } from "@/components/blocks/faq-block";
import {
  BlockImage,
  asMedia,
  fill,
  hasText,
  mediaSrc,
  resolveLink,
} from "@/components/blocks/shared";
import type { BlockOf, BlockPageContext } from "@/components/blocks/types";
import { drawingPanelParams } from "@/components/clients/drawing-params";
import { DrawingPanel } from "@/components/forms/drawing-panel";
import { UPLOAD_ANCHOR } from "@/components/how-to-order/copy";
import { Placeholder } from "@/components/ig/placeholder";
import { TextLink } from "@/components/ig/text-link";
import { ProcessingHero } from "@/components/processing/processing-hero";
import { ServiceFaq } from "@/components/processing/service-faq";
import { RichText } from "@/components/rich-text/rich-text";
import { getConditions } from "@/lib/cms/globals";
import type { PlaceholderContext } from "@/lib/domain";
import { withPrice, withPriceRichText, type SantehPrice } from "@/lib/santeh/price";
import { cn } from "@/lib/utils";
import { LayoutSchemeIcon, ShowerSchemeIcon } from "./schemes";

/**
 * Sections of the HPL partition pages (Paper mockups `2560_santeh-hpl`,
 * `2560_santeh-hpl_dushevye`, `375_santeh-hpl`, 2026-11-30). Every section reads blocks of the
 * page document; an absent or empty block renders nothing.
 */

/** The default line of the panel names the glass minimum order, which is wrong for HPL. */
const FORM_SUB = "КП за 2–3 рабочих дня";
const FORM_KP_NOTE = `${FORM_SUB}.`;
const FAQ_HEADING = "Вопросы и ответы";
const PHOTO_PLACEHOLDER = "Фото";
const HERO_PLACEHOLDER = "Фото перегородок из HPL";
const GLASS_SHOWER_LINK = {
  href: "/dushevye-peregorodki/",
  label: "Стеклянные душевые перегородки",
} as const;

const SECTION = "flex flex-col gap-8 max-sm:gap-5";
/** White card of the mockups. */
const CARD = "bg-surface border-line rounded-lg border";
const PANEL = `${CARD} flex min-w-0 flex-col gap-5 p-10 max-lg:p-8 max-sm:gap-4 max-sm:p-5`;
const TEXT_LARGE = "text-ink-3 m-0 text-[18px] leading-7 whitespace-pre-line max-sm:text-base";
const TEXT_PANEL = "text-ink-3 m-0 text-[17px] leading-[26px] max-sm:text-base";
/** Rich-text paragraphs take the size and colour of their wrapper. */
const RICH =
  "[&_p]:m-0 [&_p]:max-w-none [&_p]:text-[length:inherit] [&_p]:leading-[inherit] [&_p]:text-inherit [&_p+p]:mt-3";

interface Common {
  ctx: PlaceholderContext;
  headingId: string;
}

type CardsBlock = BlockOf<"cards"> | null;
type TableBlock = BlockOf<"table"> | null;

/** Cards that have a title; `[]` for an absent block. */
const cardItems = (block: CardsBlock) => (block?.items ?? []).filter((item) => hasText(item.title));

/** Rows with at least one value; `[]` for an absent block. */
const tableRows = (block: TableBlock) =>
  (block?.table?.rows ?? []).filter((row) => row.cells?.some((cell) => hasText(cell.value)));

const anchorOf = (block: { anchorId?: string | null } | null): string | undefined =>
  block?.anchorId?.trim() || undefined;

interface SectionProps {
  block: { anchorId?: string | null } | null;
  heading: string;
  headingId: string;
  /** `panel`: 32 px, inside a white card; `dark`: on the deep-teal panel. */
  tone?: "section" | "panel" | "dark";
  className: string;
  children: ReactNode;
}

const HEADING_CLASS = {
  section: "ig-h2 m-0 text-balance",
  panel: "ig-h3 m-0 text-balance",
  dark: "ig-h2 text-on-navy m-0 text-balance",
} as const;

function Heading({
  heading,
  headingId,
  tone = "section",
}: Pick<SectionProps, "heading" | "headingId" | "tone">) {
  if (!heading) return null;
  return (
    <h2 id={headingId} className={HEADING_CLASS[tone]}>
      {heading}
    </h2>
  );
}

/** `<section>` named by a heading that is placed inside `children`. */
function Region({ block, heading, headingId, className, children }: Omit<SectionProps, "tone">) {
  return (
    <section
      id={anchorOf(block)}
      // An editor may leave the heading empty: then there is nothing to point to.
      aria-labelledby={heading ? headingId : undefined}
      className={cn("scroll-mt-24", className)}
    >
      {children}
    </section>
  );
}

/** Region that starts with its heading. */
function HeadedRegion({ tone, children, ...region }: SectionProps) {
  return (
    <Region {...region}>
      <Heading heading={region.heading} headingId={region.headingId} tone={tone ?? "section"} />
      {children}
    </Region>
  );
}

function Photo({ image, sizes, className }: { image: unknown; sizes: string; className: string }) {
  const media = asMedia(image);
  return media ? (
    <BlockImage
      media={media}
      size="card"
      sizes={sizes}
      frameClassName={cn("aspect-auto", className)}
    />
  ) : (
    <Placeholder label={PHOTO_PLACEHOLDER} className={cn("aspect-auto", className)} />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Hero                                                                                        */
/* ------------------------------------------------------------------------------------------ */

export async function SantehHero({
  hero,
  price,
  ctx,
  page,
}: {
  hero: BlockOf<"hero"> | null;
  price: SantehPrice | null;
  ctx: PlaceholderContext;
  page: BlockPageContext;
}) {
  const conditions = await getConditions();
  // The other lines of the global (minimum order, lead time) are about glass.
  const terms = [conditions?.kpText?.trim(), conditions?.priceFixedText?.trim()].filter(hasText);
  const media = hero ? asMedia(hero.image) : null;
  const src = media ? mediaSrc(media) : null;
  const lead = hero?.lead ? withPriceRichText(hero.lead, price) : null;

  return (
    <ProcessingHero
      title={
        // Two lines, as in the mockup; narrower screens keep one so the buttons stay in view.
        <span className="xl:block xl:max-w-[800px]">
          {fill(hero?.titleOverride, ctx) || page.title}
        </span>
      }
      lead={lead ? <RichText data={lead} ctx={ctx} disableContainer /> : undefined}
      terms={terms}
      actions={
        hero || price ? (
          <>
            {price ? (
              // A full row above the buttons; in the phone column `basis-full` would be a height.
              <div className="mb-3 flex max-w-[640px] basis-full flex-col gap-1.5 max-sm:mb-0 max-sm:basis-auto">
                <p className="text-price-l m-0 tabular-nums">{price.label}</p>
                <p className="text-text-2 text-small m-0 max-xl:max-w-[440px] max-sm:max-w-none">
                  {[price.caption, price.included].filter(Boolean).join(" ")}
                </p>
              </div>
            ) : null}
            {/* The text column is capped at 640 px, so without this break the buttons could
                share the row with the price. */}
            {price ? <span aria-hidden="true" className="h-0 basis-full max-sm:hidden" /> : null}
            {hero ? (
              <CtaButtons buttons={hero.buttons} ctx={ctx} page={page} className="contents" />
            ) : null}
          </>
        ) : null
      }
      media={media && src ? { src, alt: hero?.imageAlt?.trim() || media.alt?.trim() || "" } : null}
      placeholder={HERO_PLACEHOLDER}
      indentActions
      actionsGap="tight"
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Types and objects                                                                           */
/* ------------------------------------------------------------------------------------------ */

/** Main page: kinds of partitions. ≤599 px: the first card full width, the rest without text. */
export function TypeCards({ block, ctx, headingId }: Common & { block: CardsBlock }) {
  const items = cardItems(block);
  if (items.length === 0) return null;
  return (
    <HeadedRegion
      block={block}
      heading={fill(block?.heading, ctx)}
      headingId={headingId}
      className={SECTION}
    >
      <ul className="m-0 grid list-none grid-cols-5 gap-5 p-0 max-lg:grid-cols-3 max-md:grid-cols-2 max-sm:gap-3">
        {items.map((item, index) => {
          const first = index === 0;
          const title = fill(item.title, ctx);
          const link = resolveLink(item.link);
          return (
            <li
              key={item.id ?? index}
              className={cn(
                CARD,
                "relative flex min-w-0 flex-col overflow-hidden",
                first && "max-sm:col-span-2"
              )}
            >
              <Photo
                image={item.image}
                sizes={`(max-width: 599px) ${first ? "100vw" : "50vw"}, (max-width: 1100px) 50vw, (max-width: 1365px) 33vw, 360px`}
                className={cn(
                  "h-[250px] shrink-0 rounded-none",
                  first ? "max-sm:h-[190px]" : "max-sm:h-[120px]"
                )}
              />
              <div
                className={cn(
                  "flex flex-col gap-3 p-6",
                  first ? "max-sm:p-5" : "max-sm:gap-1 max-sm:p-3.5"
                )}
              >
                <h3
                  className={cn(
                    "m-0 text-[24px] leading-[1.25] font-semibold max-xl:text-[20px]",
                    !first && "max-sm:text-base"
                  )}
                >
                  {title}
                </h3>
                {hasText(item.text) ? (
                  <p
                    className={cn(
                      "text-ink-3 m-0 text-base leading-normal",
                      !first && "max-sm:hidden"
                    )}
                  >
                    {fill(item.text, ctx)}
                  </p>
                ) : null}
                {link ? (
                  // The link covers the whole card: one large touch target.
                  <TextLink
                    href={link.href}
                    variant="arrow"
                    className={cn(
                      "after:absolute after:inset-0 after:content-['']",
                      // ≤599 px the small cards show the title only; the link stays on the card.
                      !first && "max-sm:[&_svg]:hidden"
                    )}
                  >
                    <span className={first ? undefined : "max-sm:sr-only"}>
                      {link.label ?? title}
                    </span>
                  </TextLink>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </HeadedRegion>
  );
}

/** Main page: object types, 6 per row. ≤599 px: photo and title only. */
export function ObjectGrid({ block, ctx, headingId }: Common & { block: CardsBlock }) {
  const items = cardItems(block);
  if (items.length === 0) return null;
  return (
    <HeadedRegion
      block={block}
      heading={fill(block?.heading, ctx)}
      headingId={headingId}
      className={SECTION}
    >
      <ul className="m-0 grid list-none grid-cols-6 gap-x-5 gap-y-8 p-0 max-lg:grid-cols-4 max-md:grid-cols-3 max-sm:grid-cols-2 max-sm:gap-x-3 max-sm:gap-y-5">
        {items.map((item, index) => (
          <li key={item.id ?? index} className="flex min-w-0 flex-col gap-3 max-sm:gap-2">
            <Photo
              image={item.image}
              sizes="(max-width: 599px) 50vw, (max-width: 1100px) 33vw, (max-width: 1365px) 25vw, 300px"
              className="h-[200px] shrink-0 rounded-lg max-sm:h-[116px]"
            />
            <h3 className="m-0 text-[18px] leading-6 font-semibold max-sm:text-base max-sm:leading-[21px]">
              {fill(item.title, ctx)}
            </h3>
            {hasText(item.text) ? (
              <p className="text-text-2 m-0 text-base leading-[23px] max-sm:hidden">
                {fill(item.text, ctx)}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </HeadedRegion>
  );
}

/** Shower page: kinds of cabins with plan schemes. */
export function ShowerTypes({ block, ctx, headingId }: Common & { block: CardsBlock }) {
  const items = cardItems(block);
  if (items.length === 0) return null;
  return (
    <HeadedRegion
      block={block}
      heading={fill(block?.heading, ctx)}
      headingId={headingId}
      className={SECTION}
    >
      <ul className="m-0 grid list-none grid-cols-4 gap-6 p-0 max-lg:grid-cols-2 max-sm:grid-cols-1 max-sm:gap-3">
        {items.map((item, index) => (
          <li
            key={item.id ?? index}
            className={cn(CARD, "flex flex-col items-start gap-3.5 p-8 max-sm:p-5")}
          >
            <ShowerSchemeIcon index={index} />
            <h3 className="ig-h4 m-0">{fill(item.title, ctx)}</h3>
            {hasText(item.text) ? (
              <p className="text-ink-3 m-0 text-base leading-normal">{fill(item.text, ctx)}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </HeadedRegion>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Material                                                                                    */
/* ------------------------------------------------------------------------------------------ */

/** Main page: what HPL is and its limits on the left, the properties on the right. */
export function MaterialSection({
  block,
  limits,
  ctx,
  headingId,
}: Common & { block: CardsBlock; limits: BlockOf<"callout"> | null }) {
  const items = cardItems(block);
  const heading = fill(block?.heading, ctx);
  const sub = fill(block?.sub, ctx);
  const limitsTitle = fill(limits?.heading, ctx);
  const hasLimits = limitsTitle !== "" || Boolean(limits?.body);
  if (!heading && !sub && items.length === 0 && !hasLimits) return null;
  return (
    <Region
      block={block}
      heading={heading}
      headingId={headingId}
      className="grid grid-cols-[700px_minmax(0,1fr)] items-start gap-16 max-xl:grid-cols-2 max-xl:gap-12 max-md:grid-cols-1 max-md:gap-6"
    >
      <div className="flex min-w-0 flex-col gap-6 max-sm:gap-4">
        <Heading heading={heading} headingId={headingId} />
        {sub ? <p className={TEXT_LARGE}>{sub}</p> : null}
        {hasLimits ? (
          <div
            id={anchorOf(limits)}
            className="bg-warning-bg flex scroll-mt-24 flex-col gap-2 rounded-lg p-6 max-sm:p-5"
          >
            {limitsTitle ? (
              <h3 className="text-warning-text m-0 text-[18px] leading-[25px] font-semibold">
                {limitsTitle}
              </h3>
            ) : null}
            {limits?.body ? (
              <div className={cn(RICH, "text-ink-3 text-base leading-normal")}>
                <RichText data={limits.body} ctx={ctx} disableContainer />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      {items.length > 0 ? (
        <dl className="m-0 flex min-w-0 flex-col">
          {items.map((item, index) => (
            <div
              key={item.id ?? index}
              className="border-line flex gap-6 py-5 text-[18px] leading-[26px] not-last:border-b max-sm:flex-col max-sm:gap-1 max-sm:py-4 max-sm:text-base"
            >
              <dt className="text-primary-pressed w-[220px] shrink-0 font-semibold max-lg:w-[160px] max-sm:w-auto">
                {fill(item.title, ctx)}
              </dt>
              <dd className="text-ink-3 m-0 min-w-0 grow">{fill(item.text, ctx)}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </Region>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Tables                                                                                      */
/* ------------------------------------------------------------------------------------------ */

/** HPL column when the block does not name a highlighted one (1-based, as in the CMS). */
const DEFAULT_HIGHLIGHT_COLUMN = 2;

/** Main page: materials compared, the HPL column is tinted. ≤599 px: a card per parameter. */
export function MaterialCompare({ block, ctx, headingId }: Common & { block: TableBlock }) {
  const labels = (block?.table?.columns ?? []).map((column) => fill(column.label, ctx));
  const rows = tableRows(block);
  if (labels.length === 0 || rows.length === 0) return null;
  const heading = fill(block?.heading, ctx);
  const accent = (block?.table?.highlightColumn ?? DEFAULT_HIGHLIGHT_COLUMN) - 1;
  const cellClass = "px-7 py-5 align-top max-md:px-4";
  return (
    <HeadedRegion block={block} heading={heading} headingId={headingId} className={SECTION}>
      <div className={cn(CARD, "overflow-hidden max-sm:hidden")}>
        <table className="w-full table-fixed border-collapse text-left text-base leading-6">
          <caption className="sr-only">{heading}</caption>
          <thead>
            <tr>
              {labels.map((label, index) => (
                <th
                  key={index}
                  scope="col"
                  className={cn(
                    cellClass,
                    index === 0 && "w-[280px] max-lg:w-[180px] max-md:w-[140px]",
                    index === accent
                      ? "bg-primary-light text-primary-pressed font-bold"
                      : "text-ink-3 font-semibold"
                  )}
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={row.id ?? rowIndex}>
                {labels.map((_, index) => {
                  const value = fill(row.cells?.[index]?.value, ctx);
                  return index === 0 ? (
                    <th
                      key={index}
                      scope="row"
                      className={cn(cellClass, "border-hairline text-text-2 border-t font-normal")}
                    >
                      {value}
                    </th>
                  ) : (
                    <td
                      key={index}
                      className={cn(
                        cellClass,
                        "border-t",
                        index === accent
                          ? "bg-primary-light border-line-teal text-text font-medium"
                          : "border-hairline text-ink-3"
                      )}
                    >
                      {value}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="m-0 hidden list-none flex-col gap-4 p-0 max-sm:flex">
        {rows.map((row, rowIndex) => (
          <li key={row.id ?? rowIndex} className={cn(CARD, "flex flex-col gap-2.5 p-5")}>
            <h3 className="m-0 text-[18px] leading-[23px] font-semibold">
              {fill(row.cells?.[0]?.value, ctx)}
            </h3>
            <dl className="m-0 flex flex-col gap-2.5">
              {labels.map((label, index) =>
                index === 0 ? null : (
                  <div key={index} className="text-ink-3 text-base leading-[23px]">
                    <dt
                      className={cn(
                        "inline font-semibold",
                        index === accent && "text-primary-pressed"
                      )}
                    >
                      {label}:
                    </dt>{" "}
                    <dd className="m-0 inline">{fill(row.cells?.[index]?.value, ctx)}</dd>
                  </div>
                )
              )}
            </dl>
          </li>
        ))}
      </ul>
    </HeadedRegion>
  );
}

/** White panel with a definition list from a two-column table. */
function NodesPanel({
  block,
  ctx,
  headingId,
  wide = false,
}: Common & {
  block: BlockOf<"table">;
  /** Shower page: wider names, 18 px text. */
  wide?: boolean;
}) {
  return (
    <HeadedRegion
      block={block}
      heading={fill(block.heading, ctx)}
      headingId={headingId}
      tone="panel"
      className={PANEL}
    >
      <dl className="m-0 flex flex-col">
        {tableRows(block).map((row, index) => (
          <div
            key={row.id ?? index}
            className={cn(
              "border-hairline text-ink-3 flex gap-6 py-5.5 not-last:border-b max-sm:flex-col max-sm:gap-1 max-sm:py-3.5 max-sm:text-base",
              wide ? "text-[18px] leading-[27px]" : "text-[17px] leading-[26px]"
            )}
          >
            <dt
              className={cn(
                "shrink-0 font-semibold max-sm:w-auto",
                wide ? "w-[240px] max-lg:w-[180px]" : "w-[180px] max-lg:w-[150px]"
              )}
            >
              {fill(row.cells?.[0]?.value, ctx)}
            </dt>
            <dd className="m-0 min-w-0 grow">{fill(row.cells?.[1]?.value, ctx)}</dd>
          </div>
        ))}
      </dl>
    </HeadedRegion>
  );
}

/** Main page: hardware photos on the left, the nodes panel on the right. */
export function NodesSection({
  block,
  photos,
  ctx,
  headingId,
}: Common & { block: TableBlock; photos: CardsBlock }) {
  const hasRows = tableRows(block).length > 0;
  const images = cardItems(photos);
  if (!hasRows && images.length === 0) return null;
  return (
    <div
      className={cn(
        "grid gap-6 max-md:grid-cols-1 max-sm:gap-4",
        hasRows &&
          images.length > 0 &&
          "grid-cols-[560px_minmax(0,1fr)] max-xl:grid-cols-[400px_minmax(0,1fr)]"
      )}
    >
      {images.length > 0 ? (
        <div className="flex flex-col gap-5 max-md:flex-row max-sm:gap-3">
          {images.map((item, index) => (
            <Photo
              key={item.id ?? index}
              image={item.image}
              sizes="(max-width: 1100px) 50vw, (max-width: 1535px) 400px, 560px"
              className="min-h-[300px] min-w-0 flex-1 rounded-lg max-sm:min-h-[160px]"
            />
          ))}
        </div>
      ) : null}
      {block && hasRows ? <NodesPanel block={block} ctx={ctx} headingId={headingId} /> : null}
    </div>
  );
}

type PanelTableVariant = "sizes" | "choice";

/** Column widths; the first column takes the rest. */
const PANEL_TABLE_WIDTHS: Record<PanelTableVariant, readonly string[]> = {
  sizes: ["w-[190px] max-lg:w-[140px]", "w-[170px] max-lg:w-[100px]"],
  choice: ["w-[210px] max-xl:w-[28%]", "w-[270px] max-xl:w-[34%]"],
};

/**
 * Table of a white panel. `sizes`: what / minimum (bold) / source (small), the header is for
 * assistive technology only. `choice`: visible header; ≤599 px every value carries its label.
 */
function PanelTable({
  block,
  ctx,
  caption,
  variant,
}: {
  block: BlockOf<"table">;
  ctx: PlaceholderContext;
  caption: string;
  variant: PanelTableVariant;
}) {
  const labels = (block.table?.columns ?? []).map((column) => fill(column.label, ctx));
  const sizes = variant === "sizes";
  return (
    <table className="text-ink-3 w-full border-collapse text-left text-[17px] leading-[26px] max-sm:block max-sm:text-base">
      <caption className="sr-only">{caption}</caption>
      <thead className={sizes ? "sr-only" : "max-sm:sr-only"}>
        <tr className="border-hairline border-b">
          {labels.map((label, index) => (
            <th
              key={index}
              scope="col"
              className="text-text-2 py-2.5 pr-4 text-[14px] font-normal last:pr-0"
            >
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="max-sm:block">
        {tableRows(block).map((row, rowIndex) => {
          const [head, ...cells] = row.cells ?? [];
          return (
            <tr
              key={row.id ?? rowIndex}
              className="border-hairline not-last:border-b max-sm:flex max-sm:flex-col max-sm:py-3"
            >
              <th
                scope="row"
                className={cn(
                  "py-3 pr-4 align-top font-normal max-sm:p-0",
                  !sizes && "max-sm:font-semibold"
                )}
              >
                {fill(head?.value, ctx)}
              </th>
              {cells.map((cell, index) => (
                <td
                  key={cell.id ?? index}
                  className={cn(
                    "py-3 pr-4 align-top last:pr-0 max-sm:p-0",
                    PANEL_TABLE_WIDTHS[variant][index],
                    "max-sm:w-auto",
                    sizes && index === 0 && "font-semibold",
                    sizes && index === 1 && "text-text-2 text-[14px]"
                  )}
                >
                  {sizes ? null : (
                    <span className="text-text-2 sm:hidden">{labels[index + 1]}: </span>
                  )}
                  {fill(cell.value, ctx)}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function TablePanel({
  block,
  ctx,
  headingId,
  variant,
  renderFootnote = (text) => text,
}: Common & {
  block: BlockOf<"table">;
  variant: PanelTableVariant;
  renderFootnote?: (text: string) => ReactNode;
}) {
  const heading = fill(block.heading, ctx);
  const sub = fill(block.sub, ctx);
  const footnote = fill(block.table?.footnote, ctx);
  return (
    <HeadedRegion
      block={block}
      heading={heading}
      headingId={headingId}
      tone="panel"
      className={PANEL}
    >
      {sub ? <p className={TEXT_PANEL}>{sub}</p> : null}
      <PanelTable block={block} ctx={ctx} caption={heading} variant={variant} />
      {footnote ? <p className={TEXT_PANEL}>{renderFootnote(footnote)}</p> : null}
    </HeadedRegion>
  );
}

/** Two panels side by side; a single one takes the whole row. */
function PanelPair({ left, right }: { left: ReactNode; right: ReactNode }) {
  if (!left && !right) return null;
  return (
    <div
      className={cn(
        "grid gap-6 max-md:grid-cols-1 max-sm:gap-4",
        Boolean(left && right) && "grid-cols-2"
      )}
    >
      {left}
      {right}
    </div>
  );
}

/** Main page: minimum sizes | layout variants with plan schemes. */
export function SizesAndLayouts({
  sizes,
  layouts,
  ctx,
  sizesId,
  layoutsId,
}: {
  sizes: TableBlock;
  layouts: CardsBlock;
  ctx: PlaceholderContext;
  sizesId: string;
  layoutsId: string;
}) {
  const items = cardItems(layouts);
  return (
    <PanelPair
      left={
        sizes && tableRows(sizes).length > 0 ? (
          <TablePanel block={sizes} ctx={ctx} headingId={sizesId} variant="sizes" />
        ) : null
      }
      right={
        items.length > 0 ? (
          <HeadedRegion
            block={layouts}
            heading={fill(layouts?.heading, ctx)}
            headingId={layoutsId}
            tone="panel"
            className={PANEL}
          >
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {items.map((item, index) => (
                <li
                  key={item.id ?? index}
                  className="flex min-h-[92px] items-center gap-6 max-sm:gap-4"
                >
                  <LayoutSchemeIcon index={index} />
                  <p className={cn(TEXT_PANEL, "min-w-0")}>
                    <strong className="font-semibold">{fill(item.title, ctx)}</strong>
                    {hasText(item.text) ? <> — {fill(item.text, ctx)}</> : null}
                  </p>
                </li>
              ))}
            </ul>
          </HeadedRegion>
        ) : null
      }
    />
  );
}

/** Footnote with the section name as the link; a text without the name stays plain. */
function linkGlassSection(text: string): ReactNode {
  const { href, label } = GLASS_SHOWER_LINK;
  const start = text.indexOf(label);
  if (start === -1) return text;
  return (
    <>
      {text.slice(0, start)}
      {/* `inline`, not the inline-flex of `.ig-link`: the opening quote must not be left on the
          previous line. */}
      <TextLink href={href} className="inline">
        {label}
      </TextLink>
      {text.slice(start + label.length)}
    </>
  );
}

/** Shower page: minimum sizes | «HPL или стекло» with the link to the glass section. */
export function SizesAndGlass({
  sizes,
  glass,
  ctx,
  sizesId,
  glassId,
}: {
  sizes: TableBlock;
  glass: TableBlock;
  ctx: PlaceholderContext;
  sizesId: string;
  glassId: string;
}) {
  return (
    <PanelPair
      left={
        sizes && tableRows(sizes).length > 0 ? (
          <TablePanel block={sizes} ctx={ctx} headingId={sizesId} variant="sizes" />
        ) : null
      }
      right={
        glass && tableRows(glass).length > 0 ? (
          <TablePanel
            block={glass}
            ctx={ctx}
            headingId={glassId}
            variant="choice"
            renderFootnote={linkGlassSection}
          />
        ) : null
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Dark panel, steps                                                                           */
/* ------------------------------------------------------------------------------------------ */

/** Deep-teal panel of a `cta` block; with `showPrice` the amount stands on the right. */
export function DarkPanel({
  block,
  price,
  ctx,
  page,
  headingId,
  showPrice = false,
}: Common & {
  block: BlockOf<"cta"> | null;
  price: SantehPrice | null;
  page: BlockPageContext;
  showPrice?: boolean;
}) {
  if (!block) return null;
  const heading = fill(block.heading, ctx);
  const body = block.body ? withPriceRichText(block.body, price) : null;
  return (
    <Region
      block={block}
      heading={heading}
      headingId={headingId}
      className="bg-primary-dark text-on-navy flex gap-16 rounded-xl p-14 max-lg:gap-10 max-lg:p-10 max-md:flex-col max-md:gap-6 max-sm:p-5"
    >
      <div className="flex min-w-0 grow flex-col gap-5 max-sm:gap-4">
        <Heading heading={heading} headingId={headingId} tone="dark" />
        {body ? (
          <div
            className={cn(
              RICH,
              "text-teal-wash max-w-[1200px] text-[18px] leading-7 max-sm:text-base"
            )}
          >
            <RichText data={body} ctx={ctx} disableContainer />
          </div>
        ) : null}
        <CtaButtons buttons={block.buttons} ctx={ctx} page={page} onDark />
      </div>
      {showPrice && price ? (
        <div className="flex w-[440px] shrink-0 flex-col justify-center gap-3 max-lg:w-[360px] max-md:w-auto">
          <p className="text-stat m-0 tabular-nums">{price.label}</p>
          <p className="text-teal-wash text-small m-0">{price.caption}</p>
        </div>
      ) : null}
    </Region>
  );
}

export function StepsSection({
  block,
  prepare,
  ctx,
  headingId,
}: Common & { block: BlockOf<"steps"> | null; prepare: BlockOf<"callout"> | null }) {
  const items = (block?.items ?? []).filter((item) => hasText(item.title));
  const prepareTitle = fill(prepare?.heading, ctx).replace(/:\s*$/u, "");
  const hasPrepare = prepareTitle !== "" || Boolean(prepare?.body);
  if (items.length === 0 && !hasPrepare) return null;
  return (
    <HeadedRegion
      block={block}
      heading={fill(block?.heading, ctx)}
      headingId={headingId}
      className={SECTION}
    >
      {items.length > 0 ? (
        <ol className="m-0 grid list-none grid-cols-6 gap-6 p-0 max-lg:grid-cols-3 max-md:grid-cols-2 max-sm:grid-cols-1 max-sm:gap-5">
          {items.map((item, index) => (
            <li
              key={item.id ?? index}
              className="border-brand flex flex-col gap-2.5 border-t-2 pt-5 max-sm:gap-1.5 max-sm:pt-4"
            >
              <span
                aria-hidden="true"
                className="text-primary-pressed text-[32px] leading-9 font-bold tabular-nums"
              >
                {index + 1}
              </span>
              <h3 className="m-0 text-[18px] leading-6 font-semibold">{fill(item.title, ctx)}</h3>
              {hasText(item.text) ? (
                <p className="text-ink-3 m-0 text-base leading-normal">{fill(item.text, ctx)}</p>
              ) : null}
            </li>
          ))}
        </ol>
      ) : null}
      {hasPrepare ? (
        // The title runs into the first paragraph, as in the mockup.
        <div
          id={anchorOf(prepare)}
          className={cn(
            RICH,
            "bg-primary-light text-text scroll-mt-24 rounded-lg px-8 py-6 text-[17px] leading-[26px] max-sm:p-5 max-sm:text-base [&_p:first-of-type]:inline"
          )}
        >
          {prepareTitle ? <strong className="font-semibold">{prepareTitle}: </strong> : null}
          {prepare?.body ? <RichText data={prepare.body} ctx={ctx} disableContainer /> : null}
        </div>
      ) : null}
    </HeadedRegion>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* One-item cards: the title of the section is the title of the item                           */
/* ------------------------------------------------------------------------------------------ */

function TextPanel({
  block,
  ctx,
  headingId,
  centered = false,
}: Common & {
  block: CardsBlock;
  /** Text in the middle of a panel that is stretched to the height of the photo. */
  centered?: boolean;
}) {
  const item = cardItems(block)[0];
  if (!item) return null;
  return (
    <HeadedRegion
      block={block}
      heading={fill(item.title, ctx)}
      headingId={headingId}
      tone="panel"
      className={cn(PANEL, "flex-1", centered && "justify-center")}
    >
      {hasText(item.text) ? <p className={TEXT_LARGE}>{fill(item.text, ctx)}</p> : null}
    </HeadedRegion>
  );
}

/** Main page: workshop photo | «Почему Inex» | an optional panel about documents (not seeded). */
export function WhyAndDocs({
  why,
  docs,
  ctx,
  whyId,
  docsId,
}: {
  why: CardsBlock;
  docs: CardsBlock;
  ctx: PlaceholderContext;
  whyId: string;
  docsId: string;
}) {
  const whyItem = cardItems(why)[0];
  const hasDocs = cardItems(docs).length > 0;
  if (!whyItem && !hasDocs) return null;
  const photoAndWhy = Boolean(whyItem) && !hasDocs;
  return (
    <div
      className={cn(
        "gap-6 max-sm:gap-4",
        // Grid, not flex: the padding of the panel would make the halves unequal.
        photoAndWhy ? "grid grid-cols-2 max-md:grid-cols-1" : "flex items-stretch max-md:flex-col"
      )}
    >
      {whyItem ? (
        <Photo
          image={whyItem.image}
          sizes={`(max-width: 1100px) 100vw, ${hasDocs ? 577 : 880}px`}
          className={cn(
            "min-h-[360px] min-w-0 flex-1 rounded-lg max-md:min-h-[320px] max-md:flex-none max-sm:min-h-[220px]",
            // The wider photo keeps its proportions.
            photoAndWhy && "xl:min-h-[460px]"
          )}
        />
      ) : null}
      <TextPanel block={why} ctx={ctx} headingId={whyId} centered={photoAndWhy} />
      <TextPanel block={docs} ctx={ctx} headingId={docsId} />
    </div>
  );
}

/** Shower page: photo and «Почему HPL для душевой» | the nodes panel. */
export function ShowerMaterial({
  material,
  nodes,
  ctx,
  materialId,
  nodesId,
}: {
  material: CardsBlock;
  nodes: TableBlock;
  ctx: PlaceholderContext;
  materialId: string;
  nodesId: string;
}) {
  const item = cardItems(material)[0];
  const hasNodes = tableRows(nodes).length > 0;
  const title = fill(item?.title, ctx);
  if (!item && !hasNodes) return null;
  return (
    <div
      className={cn(
        "grid gap-6 max-md:grid-cols-1 max-sm:gap-5",
        item && hasNodes && "grid-cols-[700px_minmax(0,1fr)] max-xl:grid-cols-2"
      )}
    >
      {item ? (
        <Region
          block={material}
          heading={title}
          headingId={materialId}
          className="flex min-w-0 flex-col gap-6 max-sm:gap-4"
        >
          <Photo
            image={item.image}
            sizes="(max-width: 1100px) 100vw, (max-width: 1535px) 50vw, 700px"
            className="h-[320px] shrink-0 rounded-lg max-sm:h-[220px]"
          />
          <Heading heading={title} headingId={materialId} tone="panel" />
          {hasText(item.text) ? <p className={TEXT_LARGE}>{fill(item.text, ctx)}</p> : null}
        </Region>
      ) : null}
      {nodes && hasNodes ? <NodesPanel block={nodes} ctx={ctx} headingId={nodesId} wide /> : null}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* FAQ, form                                                                                   */
/* ------------------------------------------------------------------------------------------ */

/**
 * FAQ with the prices filled in once, so the accordion and the JSON-LD show the same text. A
 * question whose price is unknown is left out.
 */
export function SantehFaq({
  block,
  price,
  ctx,
  page,
  headingId,
}: Common & {
  block: BlockOf<"faq"> | null;
  price: SantehPrice | null;
  page: BlockPageContext;
}) {
  if (!block) return null;
  const items = faqBlockItems(block, page).flatMap((item, index) => {
    const question = withPrice(item.question, price);
    const answer = withPriceRichText(item.answer, price);
    return question && answer ? [{ key: item.id ?? `faq-${index}`, question, answer }] : [];
  });
  return (
    <ServiceFaq
      heading={fill(block.heading, ctx) || FAQ_HEADING}
      headingId={headingId}
      items={items}
      ctx={ctx}
      jsonLd
      bare
    />
  );
}

export function SantehForm({
  block,
  path,
  ctx,
  headingId,
  commentLabel,
}: Common & {
  block: BlockOf<"form"> | null;
  path: string;
  /** Label of the comment field when the block does not set its own. */
  commentLabel: string;
}) {
  return (
    <DrawingPanel
      formKey="drawing"
      heading={fill(block?.heading, ctx) || undefined}
      sub={fill(block?.sub, ctx).trim() || FORM_SUB}
      headingId={headingId}
      params={{
        commentLabel,
        kpNote: FORM_KP_NOTE,
        ...drawingPanelParams(block, path, ctx),
        ...(block?.submitLabel ? { submitLabel: fill(block.submitLabel, ctx) } : {}),
      }}
      anchorId={UPLOAD_ANCHOR}
    />
  );
}
