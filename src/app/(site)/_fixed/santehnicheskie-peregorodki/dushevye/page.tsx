import { santehMetadata } from "@/components/santeh/metadata";
import { SantehShowerPage } from "@/components/santeh/shower-page";
import { SANTEH_PRICE_KEYS, SANTEH_SHOWER_PATH } from "@/lib/santeh/contract";
import type { Metadata } from "next";

/** `/santehnicheskie-peregorodki/dushevye/`: the template `2560_santeh-hpl_dushevye`. */
export function generateMetadata(): Promise<Metadata> {
  return santehMetadata(SANTEH_SHOWER_PATH, SANTEH_PRICE_KEYS.shower);
}

export default function Page() {
  return <SantehShowerPage />;
}
