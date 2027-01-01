import type { Metadata } from "next";
import Faq from "@/components/store/Faq";
import { getPage } from "@/lib/store/data";
import { siteSettings } from "@/lib/store/site";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPage("faq");
  return {
    title: seo?.title || "Frequently asked questions | Kesari by Bhumika Patel",
    description:
      seo?.description ||
      "Answers to your questions about Kesari collections, orders, customisation, fittings, shipping, exchanges and garment care.",
  };
}

export default async function FaqPage() {
  const [site, page] = await Promise.all([getPage("site"), getPage("faq")]);
  return <Faq contact={siteSettings(site).contact} page={page} />;
}
