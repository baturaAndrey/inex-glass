import { santehMetadata } from "@/components/santeh/metadata";
import { SantehPage } from "@/components/santeh/santeh-page";
import { SANTEH_PATH, SANTEH_PRICE_KEYS } from "@/lib/santeh/contract";
import type { Metadata } from "next";

/** `/santehnicheskie-peregorodki/`: the `pages` document on the template `2560_santeh-hpl`. */
export function generateMetadata(): Promise<Metadata> {
  return santehMetadata(SANTEH_PATH, SANTEH_PRICE_KEYS.main);
}

export default function Page() {
  return <SantehPage />;
}
