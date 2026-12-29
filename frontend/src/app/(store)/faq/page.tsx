import type { Metadata } from "next";
import Faq from "@/components/store/Faq";
import { getPage } from "@/lib/store/data";
import { siteSettings } from "@/lib/store/site";

export const metadata: Metadata = {
  title: "Frequently asked questions | Kesari by Bhumika Patel",
  description:
    "Answers to your questions about Kesari collections, orders, customisation, fittings, shipping, exchanges and garment care.",
};

export default async function FaqPage() {
  return <Faq contact={siteSettings(await getPage("site")).contact} />;
}
