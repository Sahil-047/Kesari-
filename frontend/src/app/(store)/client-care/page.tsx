import type { Metadata } from "next";
import ClientCareView from "@/components/store/ClientCareView";
import { getPage } from "@/lib/store/data";
import { siteSettings } from "@/lib/store/site";
import LegacyPolicyLinks from "./LegacyPolicyLinks";

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getPage("client-care");
  return {
    title: seo?.title || "Client Care | Kesari by Bhumika Patel",
    description: seo?.description || "Find sizing and measurement guidance, contact Client Care and explore our website policies.",
  };
}

export default async function ClientCarePage() {
  const [site, page] = await Promise.all([getPage("site"), getPage("client-care")]);
  const settings = siteSettings(site);
  return <ClientCareView contact={settings.contact} sizes={settings.productPage.sizes} page={page} before={<LegacyPolicyLinks />} />;
}
