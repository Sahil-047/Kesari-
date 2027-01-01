import HelpNav from "./HelpNav";
import Link from "next/link";
import ContactDetails from "@/components/store/ContactDetails";
import Photo from "@/components/store/Photo";
import { FAQ_DEFAULTS } from "@/lib/cms/helpPages";
import { mediaUrl, str, type PageContent } from "@/lib/cms/sections";
import { FAQ_CATEGORIES } from "@/lib/store/faq";
import { safeHref } from "@/lib/store/navigation";
import type { SiteSettings } from "@/lib/store/site";

/** The questions page; the Studio shows it too, for live preview and help-page fonts. */
export default function Faq({ contact, page }: { contact: SiteSettings["contact"]; page?: PageContent }) {
  const intro = page?.sections.find((s) => s.type === "faq-intro" && s.enabled)?.settings ?? {};
  const savedCategories = page?.sections.filter((s) => s.type === "faq-category" && s.enabled) ?? [];
  const categories = page?.sections.length
    ? savedCategories.map((s, idx) => ({
        id: str(s.settings, "anchor").trim() || s.id || `group-${idx + 1}`,
        sectionId: s.id,
        title: str(s.settings, "title").trim() || "Questions",
        questions: s.blocks.map((b, qIdx) => {
          const linkLabel = str(b.settings, "linkLabel").trim();
          const linkHref = safeHref(str(b.settings, "linkHref"));
          return {
            id: b.id || `${idx}-${qIdx}`,
            question: str(b.settings, "question").trim(),
            answer: str(b.settings, "answer")
              .split(/\n{2,}/)
              .map((p) => p.trim())
              .filter(Boolean),
            link: linkLabel && linkHref ? { label: linkLabel, href: linkHref } : undefined,
          };
        }).filter((q) => q.question),
      }))
    : FAQ_CATEGORIES.map((c) => ({ ...c, sectionId: undefined as string | undefined }));

  const title = str(intro, "title", FAQ_DEFAULTS.title).trim() || FAQ_DEFAULTS.title;
  const eyebrow = str(intro, "eyebrow", FAQ_DEFAULTS.eyebrow).trim();
  const image = mediaUrl(intro, "image") || "/lookbook/maharani-lehenga.jpg";
  const topicsTitle = str(intro, "topicsTitle", FAQ_DEFAULTS.topicsTitle).trim();
  const topicsIntro = str(intro, "topicsIntro", FAQ_DEFAULTS.topicsIntro).trim();
  const footerTitle = str(intro, "footerTitle", FAQ_DEFAULTS.footerTitle).trim();
  const closingEyebrow = str(intro, "closingEyebrow", FAQ_DEFAULTS.closingEyebrow).trim();
  const closingQuote = str(intro, "closingQuote", FAQ_DEFAULTS.closingQuote).trim();

  return (
    <div data-page="help" className="container-x pb-20 pt-4 lg:pb-28">
      <div className="mx-auto max-w-4xl [overflow-wrap:anywhere]">
        <HelpNav current="/faq" />
        <div data-section={page ? "faq-intro" : undefined}>
          <header className="mb-6 text-center lg:mb-8">
            <h1 className="display text-title ">{title}</h1>
            {eyebrow ? <p className="eyebrow mt-3">{eyebrow}</p> : null}
          </header>

          <div className="relative aspect-[5/2] overflow-hidden rounded-lg bg-champagne lg:aspect-[4/1]">
            <Photo
              src={image}
              alt=""
              sizes="(max-width: 895px) 100vw, 896px"
              position="50% 43%"
              priority
            />
          </div>
        </div>

        <section aria-labelledby={topicsTitle ? "faq-topics" : undefined} className="mt-6 lg:mt-8">
          <div className="mx-auto max-w-2xl text-center">
            {topicsTitle ? <h2 id="faq-topics" className="display text-h3 ">{topicsTitle}</h2> : null}
            {topicsIntro ? <p className="lede mt-3">{topicsIntro}</p> : null}
          </div>

          <div className="mt-8 lg:mt-10">
            {categories.filter((category) => category.questions.length).map((category) => (
              <section key={category.id} id={category.id} data-section={category.sectionId} className="scroll-mt-28 border-t border-gold/40 py-6 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:py-8">
                <h3 className="pb-3 font-serif text-h4 font-semibold leading-snug text-burgundy lg:pt-3">
                  {category.title}
                </h3>
                <div>
                  {category.questions.map((faq) => (
                    <details key={faq.id} id={`faq-question-${faq.id}`} className="acc scroll-mt-28 border-t border-hairline first:border-t-0">
                      <summary className="gap-4 py-3 text-lead font-semibold leading-snug text-ink hover:text-rose ">
                        {faq.question}
                      </summary>
                      <div className="mb-4 space-y-3 border-l border-gold/45 pl-4 pr-4 text-ink-muted lg:pr-8">
                        {faq.answer.map((paragraph, index) => (
                          <p key={index} className="lede">{paragraph}</p>
                        ))}
                        {faq.link ? (
                          <Link href={faq.link.href} className="inline-flex min-h-11 items-center text-burgundy underline underline-offset-4 hover:text-rose">
                            {faq.link.label}
                          </Link>
                        ) : null}
                      </div>
                    </details>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>

        <div className="mt-8 border-y border-gold/30 bg-champagne/40 px-5 py-9 text-center">
          {footerTitle ? <h2 className="display text-h3">{footerTitle}</h2> : null}
          <ContactDetails contact={contact} message="Hello Kesari, I would like some assistance from the Client Care team." />
          {closingEyebrow || closingQuote ? (
            <div className="mt-8">
              {closingEyebrow ? <p className="eyebrow">{closingEyebrow}</p> : null}
              {closingQuote ? <p className="mt-2 font-serif text-lead italic text-ink-muted">{closingQuote}</p> : null}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
