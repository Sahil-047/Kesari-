import HelpNav from "./HelpNav";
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
    <div data-page="help" data-section={page ? "client-care-page" : undefined} className="container-x pb-20 pt-4 lg:pb-28">
      <div className="mx-auto max-w-5xl [overflow-wrap:anywhere]">
        <HelpNav current="/client-care" />
        {before}
        <h1 className="display text-center text-title ">{title}</h1>
        <section id="sizing" className="mt-8 scroll-mt-28 border-t border-gold/35 pt-8">
          {sizeGuideTitle ? <h2 className="display text-center text-h3">{sizeGuideTitle}</h2> : null}
          <div className="mt-7 grid gap-x-10 gap-y-9 lg:grid-cols-2">
            {[false, true].filter((menswear) => (menswear ? sizes.men : sizes.women).length > 1).map((menswear) => (
              <div key={String(menswear)} className="mx-auto w-full min-w-0 max-w-xl only:col-span-full">
                <h3 className="mb-4 px-4 text-lead font-semibold">{menswear ? "Menswear" : "Womenswear"}</h3>
                <div className="overflow-x-auto border-y border-gold/30 pt-4">
                  <SizeTable table={menswear ? sizes.men : sizes.women} menswear={menswear} />
                </div>
              </div>
            ))}
          </div>
          {sizeGuideNote ? <p className="lede mx-auto mt-6 max-w-2xl text-center">{sizeGuideNote}</p> : null}
        </section>
        {(madeToMeasureTitle || madeToMeasureParagraphs.length > 0) && (
        <section className="mx-auto mt-10 max-w-3xl border-t border-gold/40 pt-8">
          {madeToMeasureTitle ? <h2 className="text-lead font-semibold">{madeToMeasureTitle}</h2> : null}
          {madeToMeasureParagraphs.map((text, i) => <p key={i} className="lede mt-3">{text}</p>)}
        </section>
        )}
        <ClientCareContactBox contact={contact} title={contactTitle} note={contactNote} />
      </div>
    </div>
  );
}
