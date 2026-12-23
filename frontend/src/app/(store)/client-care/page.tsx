import type { Metadata } from "next";
import Link from "next/link";
import ClientCareContact from "@/components/store/ClientCareContact";
import { sizingGuidance } from "@/lib/store/faq";
import LegacyPolicyLinks from "./LegacyPolicyLinks";

export const metadata: Metadata = {
  title: "Client Care | Kesari by Bhumika Patel",
  description: "Find sizing and measurement guidance, contact Client Care and explore our website policies.",
};

export default function ClientCarePage() {
  return (
    <div className="container-x max-w-3xl pb-24 pt-10 lg:pt-16">
      <LegacyPolicyLinks />
      <h1 className="display text-center text-[2.6rem] lg:text-[3.6rem]">Client Care</h1>
      <section id="sizing" className="mt-10 scroll-mt-28 border-t border-hairline pt-8">
        <h2 className="display text-[2rem]">Sizing and custom fits</h2>
        <h3 className="mt-6 text-xl font-semibold">Made-to-measure orders</h3>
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
