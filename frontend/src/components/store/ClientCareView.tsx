import Link from "next/link";
import ClientCareContactBox from "@/components/store/ClientCareContactBox";
import SizeTable from "@/components/store/pdp/SizeTable";
import { CLIENT_CARE_DEFAULTS } from "@/lib/cms/helpPages";
import { str, type PageContent } from "@/lib/cms/sections";
import type { SiteSettings } from "@/lib/store/site";

export default function ClientCareView({
  contact,
  sizes,
  page,
  before,
}: {
  contact: SiteSettings["contact"];
  sizes: SiteSettings["productPage"]["sizes"];
  page?: PageContent;
  before?: React.ReactNode;
}) {
  const s = page?.sections.find((sec) => sec.type === "client-care-page" && sec.enabled)?.settings ?? {};
  const title = str(s, "title", CLIENT_CARE_DEFAULTS.title).trim() || CLIENT_CARE_DEFAULTS.title;
  const sizeGuideTitle = str(s, "sizeGuideTitle", CLIENT_CARE_DEFAULTS.sizeGuideTitle).trim();
  const sizeGuideNote = str(s, "sizeGuideNote", CLIENT_CARE_DEFAULTS.sizeGuideNote).trim();
  const madeToMeasureTitle = str(s, "madeToMeasureTitle", CLIENT_CARE_DEFAULTS.madeToMeasureTitle).trim();
  const madeToMeasureParagraphs = str(s, "madeToMeasureBody", CLIENT_CARE_DEFAULTS.madeToMeasureBody)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const contactTitle = str(s, "contactTitle", CLIENT_CARE_DEFAULTS.contactTitle).trim() || CLIENT_CARE_DEFAULTS.contactTitle;
  const contactNote = str(s, "contactNote", CLIENT_CARE_DEFAULTS.contactNote).trim();

  return (
    <div data-page="help" data-section={page ? "client-care-page" : undefined} className="container-x max-w-3xl pb-24 pt-10 lg:pt-16">
      {before}
      <h1 className="display text-center text-title ">{title}</h1>
      <section id="sizing" className="mt-8 scroll-mt-28">
        {sizeGuideTitle ? <h2 className="display text-center text-h3">{sizeGuideTitle}</h2> : null}
        <div className="mt-6 grid gap-x-10 gap-y-9 md:grid-cols-2">
          {[false, true].filter((menswear) => (menswear ? sizes.men : sizes.women).length > 1).map((menswear) => (
            <div key={String(menswear)}>
              <h3 className="mb-4 px-4 text-lead font-semibold">{menswear ? "Menswear" : "Womenswear"}</h3>
              <SizeTable table={menswear ? sizes.men : sizes.women} menswear={menswear} />
            </div>
          ))}
        </div>
        {sizeGuideNote ? <p className="lede mt-6">{sizeGuideNote}</p> : null}
        {madeToMeasureTitle ? <h3 className="mt-9 text-lead font-semibold">{madeToMeasureTitle}</h3> : null}
        {madeToMeasureParagraphs.map((text, i) => <p key={i} className="lede mt-3">{text}</p>)}
      </section>
      <nav aria-label="Client Care" className="mt-6 flex flex-wrap gap-x-6 text-burgundy underline underline-offset-4">
        <Link className="inline-flex min-h-11 items-center" href="/policies">Website Policies</Link>
        <Link className="inline-flex min-h-11 items-center" href="/faq">Frequently asked questions</Link>
      </nav>
      <ClientCareContactBox contact={contact} title={contactTitle} note={contactNote} />
    </div>
  );
}
