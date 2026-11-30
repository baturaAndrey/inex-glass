import { getSnippets } from "@/lib/cms/globals";
import { resolvePrice, type SantehPrice } from "./price";
import type { SantehPriceKey } from "./contract";

/** Price of an HPL page from the `snippets` global; `null` when the snippet is missing or empty. */
export async function getSantehPrice(key: SantehPriceKey): Promise<SantehPrice | null> {
  const snippets = await getSnippets();
  return resolvePrice(snippets?.items?.find((item) => item.key === key));
}
