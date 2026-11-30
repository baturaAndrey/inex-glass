import type { Navigation } from "@/payload-types";
import { SANTEH_NAV_LABEL, SANTEH_PATH } from "./contract";

/**
 * Adds the HPL section to a stored `navigation` global: header catalog → «Конструкции» and footer
 * → «Каталог». Pure part of `scripts/ops/add-santeh-nav.ts`; stored rows keep their ids and order.
 */

type MegaMenu = NonNullable<Navigation["megaMenus"]>[number];
type MegaColumn = NonNullable<MegaMenu["columns"]>[number];
type FooterColumn = NonNullable<NonNullable<Navigation["footer"]>["columns"]>[number];
type Column = MegaColumn | FooterColumn;
type MegaRow = NonNullable<MegaColumn["links"]>[number];
/** Row of either menu: the footer has neither hints nor chips. */
type Row = Pick<MegaRow, "id" | "link" | "subLinks">;

const CATALOG_KEY = "catalog";
const HEADER_COLUMN = "Конструкции";
const FOOTER_COLUMN = "Каталог";
const ANCHOR_LABEL = "Стеклянные перегородки";

export type NavAction = "add" | "present";

export interface NavPatch {
  /** Whole top-level fields: Payload replaces arrays, so every stored row is passed back. */
  data: {
    megaMenus: MegaMenu[];
    footer: NonNullable<Navigation["footer"]>;
  };
  actions: { header: NavAction; footer: NavAction };
}

const newRow = () => ({
  link: { type: "custom" as const, url: SANTEH_PATH, label: SANTEH_NAV_LABEL, newTab: false },
});

const idOf = (value: unknown): unknown =>
  typeof value === "object" && value !== null && "id" in value ? value.id : value;

/** A custom link to the section, a link to its document or a chip under another link. */
function pointsToSection(row: Row, pageId: string | null): boolean {
  const { type, url, doc } = row.link;
  const direct =
    type === "custom"
      ? url?.trim() === SANTEH_PATH
      : pageId !== null && idOf(doc?.value) === pageId;
  return direct || (row.subLinks ?? []).some((chip) => chip.url.trim() === SANTEH_PATH);
}

const rowsOf = (column: Column): Row[] => column.links ?? [];

const hasSection = (columns: readonly Column[], pageId: string | null): boolean =>
  columns.some((column) => rowsOf(column).some((row) => pointsToSection(row, pageId)));

/** The only column with the title; anything else needs a human decision. */
function columnIndex(columns: readonly Column[], title: string, place: string): number {
  const matches = columns.flatMap((column, index) =>
    column.title.trim() === title ? [index] : []
  );
  const [index] = matches;
  if (index === undefined) throw new Error(`${place}: колонка «${title}» не найдена`);
  if (matches.length > 1) {
    throw new Error(`${place}: колонок «${title}» несколько (${matches.length})`);
  }
  return index;
}

/** Copy of the columns with the entry in column `target`. */
function withEntry<T extends Column>(columns: readonly T[], target: number): T[] {
  return columns.map((column, index) => {
    if (index !== target) return column;
    const links = rowsOf(column);
    const anchor = links.findIndex((row) => row.link.label.trim() === ANCHOR_LABEL);
    const position = anchor === -1 ? links.length : anchor + 1;
    return {
      ...column,
      links: [...links.slice(0, position), newRow(), ...links.slice(position)],
    };
  });
}

/**
 * Plan of the change. A place whose links already lead to the section stays as it is. Throws when
 * a target column is missing or ambiguous: nothing is written then, not even the other place.
 */
export function patchNavigation(navigation: Navigation, pageId: string | null): NavPatch {
  const menus = navigation.megaMenus ?? [];
  const menu = menus.find(({ key }) => key === CATALOG_KEY);
  if (!menu) throw new Error(`шапка: мега-меню «${CATALOG_KEY}» не найдено`);
  const headerColumns = menu.columns ?? [];
  const headerIndex = columnIndex(headerColumns, HEADER_COLUMN, "шапка");

  const footer = navigation.footer ?? {};
  const footerColumns = footer.columns ?? [];
  const footerIndex = columnIndex(footerColumns, FOOTER_COLUMN, "подвал");

  const actions = {
    header: hasSection(headerColumns, pageId) ? "present" : "add",
    footer: hasSection(footerColumns, pageId) ? "present" : "add",
  } as const;

  return {
    data: {
      megaMenus:
        actions.header === "add"
          ? menus.map((item) =>
              item === menu ? { ...menu, columns: withEntry(headerColumns, headerIndex) } : item
            )
          : menus,
      footer:
        actions.footer === "add"
          ? { ...footer, columns: withEntry(footerColumns, footerIndex) }
          : footer,
    },
    actions,
  };
}

/** Printable rows of both menus, ids included (the before/after diff of the script). */
export function navigationLines({
  megaMenus,
  footer,
}: Pick<Navigation, "megaMenus" | "footer">): string[] {
  const lines = (place: string, columns: readonly Column[]) =>
    columns.flatMap((column) =>
      rowsOf(column).map(({ id, link }) => {
        const target = link.type === "custom" ? link.url : `doc:${String(idOf(link.doc?.value))}`;
        return `${place} / ${column.title} / ${link.label} → ${target} [${id ?? "новая"}]`;
      })
    );
  return [
    ...(megaMenus ?? []).flatMap((menu) => lines(`шапка:${menu.key}`, menu.columns ?? [])),
    ...lines("подвал", footer?.columns ?? []),
  ];
}
