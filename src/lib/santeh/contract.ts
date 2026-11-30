/**
 * Contract of the HPL partition pages: the seed writes by these ids, the templates read by them.
 * Import-free, so both sides (and unit tests) can load it without Payload or React.
 */

export const SANTEH_PATH = "/santehnicheskie-peregorodki/";
export const SANTEH_SHOWER_PATH = "/santehnicheskie-peregorodki/dushevye/";

/** Menu entry of the main page: header catalog and footer. */
export const SANTEH_NAV_LABEL = "Сантехнические перегородки из HPL";

/** `anchorId` of the blocks; templates place blocks by `blockType` + `anchorId`. */
export const SANTEH_ANCHORS = {
  types: "types",
  objects: "objects",
  material: "material",
  limits: "limits",
  compare: "compare",
  nodes: "nodes",
  nodePhotos: "node-photos",
  sizes: "sizes",
  layouts: "layouts",
  price: "price",
  steps: "steps",
  prepare: "prepare",
  why: "why",
  docs: "docs",
  glass: "glass",
  send: "send",
} as const;

/** Keys of the price items in the `snippets` global. */
export const SANTEH_PRICE_KEYS = {
  main: "santeh-hpl-price",
  shower: "santeh-hpl-dush-price",
} as const;

export type SantehPriceKey = (typeof SANTEH_PRICE_KEYS)[keyof typeof SANTEH_PRICE_KEYS];

/** Replaced with the amount without «от»: «20 800 ₽/м²» (NBSP, DESIGN.md §10). */
export const PRICE_TOKEN = "{цена_hpl}";
/** Replaced with the caption, a whole sentence that ends with its own full stop. */
export const CAPTION_TOKEN = "{подпись_цены_hpl}";
