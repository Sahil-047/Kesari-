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
  const categories = savedCategories.length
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
    <div data-page="help" className="container-x max-w-4xl pb-16 pt-8 lg:pb-24 lg:pt-10">
      <div data-section={page ? "faq-intro" : undefined}>
        <header className="mb-5 text-center lg:mb-6">
          <h1 className="display text-title ">{title}</h1>
          {eyebrow ? <p className="eyebrow mt-3">{eyebrow}</p> : null}
        </header>

        <div className="relative aspect-video overflow-hidden rounded-lg bg-champagne lg:aspect-[12/5]">
          <Photo
            src={image}
            alt="The Kesari Maharani bridal lehenga with gold embroidery and a red veil"
            sizes="(max-width: 895px) 100vw, 896px"
            position="50% 43%"
            priority
          />
        </div>
      </div>

      <section aria-labelledby="faq-topics" className="mt-6 lg:mt-8">
        <div className="mx-auto max-w-2xl text-center">
          {topicsTitle ? <h2 id="faq-topics" className="display text-h3 ">{topicsTitle}</h2> : null}
          {topicsIntro ? <p className="lede mt-3">{topicsIntro}</p> : null}
        </div>

        <div className="mt-6 border-t border-hairline lg:mt-8">
          {categories.map((category) => (
            <details key={category.id} id={category.id} data-section={category.sectionId} className="acc border-b border-hairline">
              <summary className="min-h-16 gap-4 px-1 py-4 font-serif text-h4 font-semibold leading-snug text-burgundy hover:text-rose lg:min-h-[4.5rem] lg:px-2 ">
                {category.title}
              </summary>
              <div className="mb-5 ml-3 border-l border-gold/40 pl-4 lg:mb-7 lg:ml-5 lg:pl-6">
                {category.questions.map((faq) => (
                  <details key={faq.id} id={`faq-question-${faq.id}`} className="acc border-t border-hairline first:border-t-0">
                    <summary className="gap-4 py-3 text-lead font-semibold leading-snug text-ink hover:text-rose ">
                      {faq.question}
                    </summary>
                    <div className="space-y-3 pb-5 pr-4 text-ink-muted lg:pr-8">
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
            </details>
          ))}
        </div>
      </section>

      <div className="mt-10 text-center lg:mt-12">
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
  );
}
