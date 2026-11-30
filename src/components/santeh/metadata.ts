import { NOT_FOUND_METADATA } from "@/components/page/not-found-response";
import { getPlaceholderContext } from "@/lib/cms/globals";
import { getPageByPath } from "@/lib/cms/queries";
import type { SantehPriceKey } from "@/lib/santeh/contract";
import { getSantehPrice } from "@/lib/santeh/get-price";
import { dropPriceSentences, withPrice, type SantehPrice } from "@/lib/santeh/price";
import { buildMetadata } from "@/lib/seo/metadata";
import { pickOgImage } from "@/lib/seo/og-image";
import type { Metadata } from "next";

/** Text with the price filled in; without a price, the text minus the sentences that need it. */
function resolveText(text: string | null | undefined, price: SantehPrice | null): string {
  const value = text ?? "";
  return withPrice(value, price) ?? dropPriceSentences(value);
}

/**
 * Metadata of the HPL pages. The steps of `fixedPageMetadata`, with the price tokens replaced
 * BEFORE `buildMetadata`: it copies the title and description into Open Graph and Twitter.
 */
export async function santehMetadata(path: string, priceKey: SantehPriceKey): Promise<Metadata> {
  const page = await getPageByPath(path);
  if (!page) return NOT_FOUND_METADATA;
  const [placeholders, price] = await Promise.all([
    getPlaceholderContext(),
    getSantehPrice(priceKey),
  ]);
  return buildMetadata({
    seo: {
      ...page.seo,
      title: resolveText(page.seo?.title, price),
      description: resolveText(page.seo?.description, price),
    },
    path: page.path ?? path,
    fallbackTitle: page.seo?.h1 || page.title,
    placeholders,
    // Generated placeholders (`gen-*`) never become og:image (`pickOgImage`).
    image: pickOgImage([page.seo?.ogImage]),
  });
}
