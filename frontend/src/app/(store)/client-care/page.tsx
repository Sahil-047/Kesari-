import type { Metadata } from "next";
import Link from "next/link";
import ClientCareContact from "@/components/store/ClientCareContact";
import SizeTable from "@/components/store/pdp/SizeTable";
import { getPage } from "@/lib/store/data";
import { sizingGuidance } from "@/lib/store/faq";
import { siteSettings } from "@/lib/store/site";
import LegacyPolicyLinks from "./LegacyPolicyLinks";

export const metadata: Metadata = {
  title: "Client Care | Kesari by Bhumika Patel",
  description: "Find sizing and measurement guidance, contact Client Care and explore our website policies.",
};

export default async function ClientCarePage() {
  const { sizes } = siteSettings(await getPage("site")).productPage;
  return (
    <div data-page="help" className="container-x max-w-3xl pb-24 pt-10 lg:pt-16">
      <LegacyPolicyLinks />
      <h1 className="display text-center text-title ">Client Care</h1>
      <section id="sizing" className="mt-8 scroll-mt-28">
        <h2 className="display text-center text-h3">Size guide</h2>
        <div className="mt-6 grid gap-x-10 gap-y-9 md:grid-cols-2">
          {[false, true].filter((menswear) => (menswear ? sizes.men : sizes.women).length > 1).map((menswear) => (
            <div key={String(menswear)}>
              <h3 className="mb-4 px-4 text-lead font-semibold">{menswear ? "Menswear" : "Womenswear"}</h3>
              <SizeTable table={menswear ? sizes.men : sizes.women} menswear={menswear} />
            </div>
          ))}
        </div>
        <p className="lede mt-6">Body measurements in inches. Every piece is finished by hand, so the atelier confirms your measurements before cutting.</p>
        <h3 className="mt-9 text-lead font-semibold">Made-to-measure orders</h3>
        {sizingGuidance.map((text) => <p key={text} className="lede mt-3">{text}</p>)}
      </section>
      <nav aria-label="Client Care" className="mt-6 flex flex-wrap gap-x-6 text-burgundy underline underline-offset-4">
        <Link className="inline-flex min-h-11 items-center" href="/policies">Website Policies</Link>
        <Link className="inline-flex min-h-11 items-center" href="/faq">Frequently asked questions</Link>
      </nav>
      <ClientCareContact />
    </div>
  );
}
