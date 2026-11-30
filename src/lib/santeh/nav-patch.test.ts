import { describe, expect, it } from "vitest";
import type { Navigation } from "@/payload-types";
import { SANTEH_NAV_LABEL, SANTEH_PATH } from "./contract";
import { navigationLines, patchNavigation } from "./nav-patch";

const PAGE_ID = "page-id";

interface Row {
  id?: string;
  link: object;
}

const row = (id: string, label: string, url: string): Row => ({
  id,
  link: { type: "custom", url, label, newTab: false },
});
const docRow = (id: string, value: string): Row => ({
  id,
  link: { type: "doc", doc: { relationTo: "pages", value }, label: id },
});
const ENTRY: Row = {
  link: { type: "custom", url: SANTEH_PATH, label: SANTEH_NAV_LABEL, newTab: false },
};

const GLASS = row("h1", "Стеклянные перегородки", "/steklyannye-peregorodki/");
const CANOPIES = row("h2", "Козырьки", "/steklyannye-kozyrki/");
const FOOTER_GLASS = row("f1", "Стеклянные перегородки", "/steklyannye-peregorodki/");

const PROMO = { title: "x", buttonLabel: "x", buttonKind: "quiz" };
const GLASS_COLUMN = "Стекло";
const COMPANY_COLUMN = "Компания";

interface Stored {
  header?: Row[];
  footer?: Row[];
  headerTitle?: string;
  footerTitle?: string;
  /** Rows of the first header column. */
  glass?: Row[];
}

/** Fixture of the fields the patch reads; the rest of the global is irrelevant to it. */
function nav({
  header = [GLASS, CANOPIES],
  footer = [FOOTER_GLASS],
  headerTitle = "Конструкции",
  footerTitle = "Каталог",
  glass = [row("g1", "Триплекс", "/tripleks/")],
}: Stored = {}): Navigation {
  return {
    id: "nav",
    megaMenus: [
      { id: "services", key: "services", label: "Услуги", columns: [], promoCard: PROMO },
      {
        id: "catalog",
        key: "catalog",
        label: "Каталог",
        columns: [
          { id: "c0", title: GLASS_COLUMN, links: glass },
          { id: "c1", title: headerTitle, links: header },
        ],
        promoCard: PROMO,
      },
    ],
    footer: {
      columns: [
        { id: "fc0", title: footerTitle, links: footer },
        { id: "fc1", title: COMPANY_COLUMN, links: [row("f9", "О компании", "/o-kompanii/")] },
      ],
      bottomLinks: [row("b1", "Политика", "/politika-konfidencialnosti/")],
      showContactsColumn: true,
    },
  } as unknown as Navigation;
}

const menusOf = ({ megaMenus, footer }: Navigation) => ({ megaMenus, footer });

describe("patchNavigation", () => {
  it("inserts one row per place after the glass partitions, nothing else changes", () => {
    const source = nav();
    const before = structuredClone(source);
    const { data, actions } = patchNavigation(source, PAGE_ID);
    expect(actions).toEqual({ header: "add", footer: "add" });
    expect(data).toEqual(
      menusOf(nav({ header: [GLASS, ENTRY, CANOPIES], footer: [FOOTER_GLASS, ENTRY] }))
    );
    expect(source).toEqual(before);
  });

  it("without the glass partitions the row goes to the end", () => {
    const { data } = patchNavigation(nav({ header: [CANOPIES], footer: [] }), PAGE_ID);
    expect(data).toEqual(menusOf(nav({ header: [CANOPIES, ENTRY], footer: [ENTRY] })));
  });

  it("a second run changes nothing", () => {
    const first = patchNavigation(nav(), PAGE_ID);
    const again = patchNavigation({ ...nav(), ...first.data }, PAGE_ID);
    expect(again.actions).toEqual({ header: "present", footer: "present" });
    expect(again.data).toEqual(first.data);
  });

  it.each([
    ["renamed custom link", row("own", "Перегородки HPL", SANTEH_PATH)],
    ["link to the document", docRow("own", PAGE_ID)],
  ])("an existing entry is kept, the other place is filled: %s", (_name, own) => {
    const stored = { header: [own, GLASS] };
    const { data, actions } = patchNavigation(nav(stored), PAGE_ID);
    expect(actions).toEqual({ header: "present", footer: "add" });
    expect(data).toEqual(menusOf(nav({ ...stored, footer: [FOOTER_GLASS, ENTRY] })));
  });

  it("an entry in another column of the same menu counts as present", () => {
    const source = nav({ glass: [row("own", "HPL", SANTEH_PATH)] });
    expect(patchNavigation(source, PAGE_ID).actions.header).toBe("present");
  });

  it.each([PAGE_ID, null])("a link to another document is not the entry (page: %s)", (pageId) => {
    const source = nav({ header: [docRow("other", "other-id")] });
    expect(patchNavigation(source, pageId).actions.header).toBe("add");
  });

  it.each([
    ["header column", nav({ headerTitle: "Другое" }), "шапка: колонка"],
    ["footer column", nav({ footerTitle: "Другое" }), "подвал: колонка"],
    ["catalog menu", { ...nav(), megaMenus: [] }, "мега-меню"],
    ["footer", { ...nav(), footer: {} }, "подвал: колонка"],
    ["ambiguous title", duplicatedFooterColumn(), "несколько"],
  ])("refuses: %s", (_name, source, message) => {
    expect(() => patchNavigation(source, PAGE_ID)).toThrow(message);
  });
});

function duplicatedFooterColumn(): Navigation {
  const source = nav();
  for (const column of source.footer?.columns ?? []) column.title = "Каталог";
  return source;
}

describe("navigationLines", () => {
  it("prints the rows with their ids, a planned one without", () => {
    expect(navigationLines(patchNavigation(nav(), PAGE_ID).data)).toContain(
      `подвал / Каталог / ${SANTEH_NAV_LABEL} → ${SANTEH_PATH} [новая]`
    );
    expect(navigationLines(nav({ header: [docRow("d", PAGE_ID)] }))).toContain(
      `шапка:catalog / Конструкции / d → doc:${PAGE_ID} [d]`
    );
  });
});
