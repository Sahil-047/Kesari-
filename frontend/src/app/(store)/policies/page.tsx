import type { Metadata } from "next";
import PoliciesView from "@/components/store/PoliciesView";
import { getPage } from "@/lib/store/data";
import { siteSettings } from "@/lib/store/site";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPage("policies");
  return {
    title: seo?.title || "Website Policies | Kesari by Bhumika Patel",
    description:
      seo?.description ||
      "Explore garment care, shipping, returns and exchanges, fittings, alterations and international customs and duties at Kesari by Bhumika Patel.",
  };
}

export default async function PoliciesPage() {
  const [site, page] = await Promise.all([getPage("site"), getPage("policies")]);
  return <PoliciesView contact={siteSettings(site).contact} page={page} />;
}
