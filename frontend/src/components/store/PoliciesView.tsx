import HelpNav from "./HelpNav";
import ClientCareContactBox from "@/components/store/ClientCareContactBox";
import { parsePolicyBlocks, POLICIES_DEFAULTS, type PolicyBlock } from "@/lib/cms/helpPages";
import { str, type PageContent } from "@/lib/cms/sections";
import { policies } from "@/lib/store/policies";
import { policySections } from "@/lib/store/policySections";
import type { SiteSettings } from "@/lib/store/site";

type PolicyItem = { id: string; sectionId?: string; title: string; blocks: PolicyBlock[] };

function Contents({ items }: { items: PolicyItem[] }) {
  return (
    <nav aria-label="Policy sections">
      <ol className="mt-3 divide-y divide-gold/25">
        {items.map(({ id, title }, index) => (
          <li key={id}>
            <a href={`#${id}`} className="flex min-h-12 items-baseline gap-4 py-3 leading-snug hover:text-burgundy">
              <span aria-hidden className="text-meta tabular-nums text-gold-deep">{String(index + 1).padStart(2, "0")}</span>
              {title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default function PoliciesView({ contact, page }: { contact: SiteSettings["contact"]; page?: PageContent }) {
  const intro = page?.sections.find((s) => s.type === "policies-intro" && s.enabled)?.settings ?? {};
  const saved = page?.sections.filter((s) => s.type === "policy-section" && s.enabled) ?? [];
  const items: PolicyItem[] = page?.sections.length
    ? saved.map((s, i) => ({
        id: str(s.settings, "anchor").trim() || s.id || `policy-${i + 1}`,
        sectionId: s.id,
        title: str(s.settings, "title").trim() || `Policy ${i + 1}`,
        blocks: parsePolicyBlocks(str(s.settings, "body")),
      }))
    : policySections.map(({ id, title }) => ({ id, title, blocks: policies[id] }));

  const eyebrow = str(intro, "eyebrow", POLICIES_DEFAULTS.eyebrow).trim();
  const title = str(intro, "title", POLICIES_DEFAULTS.title).trim() || POLICIES_DEFAULTS.title;
  const lede = str(intro, "lede", POLICIES_DEFAULTS.lede).trim();
  const contactTitle = str(intro, "contactTitle", POLICIES_DEFAULTS.contactTitle).trim() || POLICIES_DEFAULTS.contactTitle;
  const contactNote = str(intro, "contactNote", POLICIES_DEFAULTS.contactNote).trim();

  return (
    <div data-page="help" className="container-x pb-20 pt-4 lg:pb-28">
      <div className="mx-auto max-w-6xl [overflow-wrap:anywhere]">
        <HelpNav current="/policies" />
        <header id="policies" data-section={page ? "policies-intro" : undefined} className="scroll-mt-28 pb-10 text-center lg:pb-14">
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h1 className="display mt-3 text-title ">{title}</h1>
          {lede ? <p className="lede mx-auto mt-3 max-w-xl">{lede}</p> : null}
        </header>
        <div className="grid items-start lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-20">
          {items.length > 0 && <aside className="follow-header sticky top-[calc(var(--header-offset)+2rem)] hidden max-h-[calc(100dvh-var(--header-offset)-4rem)] overflow-y-auto border-y border-gold/40 bg-champagne/30 px-5 py-5 lg:block">
            <p className="eyebrow">On this page</p>
            <Contents items={items} />
          </aside>}
          {items.length > 0 && <details className="acc border-t border-gold/40 lg:hidden">
            <summary className="text-lead font-semibold text-burgundy">On this page</summary>
            <Contents items={items} />
          </details>}
          <div className="min-w-0 lg:col-start-2">
            {items.map(({ id, sectionId, title: secTitle, blocks }, index) => (
              <section key={id} id={id} data-section={sectionId} aria-labelledby={`${id}-title`} className="scroll-mt-28 border-t border-gold/40 py-8 target:border-burgundy lg:py-10 first:lg:pt-5">
                <h2 id={`${id}-title`} className="display text-h3 "><span className="mr-3 text-gold-deep">{String(index + 1).padStart(2, "0")}</span>{secTitle}</h2>
                <div className="max-w-[68ch] text-body leading-relaxed text-ink-muted">
                  {blocks.map((block, i) => {
                    if (typeof block === "string") return <p key={i} className="mt-4">{block}</p>;
                    if ("heading" in block) return <h3 key={i} className="mt-7 text-lead font-semibold text-ink">{block.heading}</h3>;
                    return (
                      <ul key={i} className="mt-3 list-disc space-y-2 pl-5 marker:text-gold-deep">
                        {block.list.map((text) => <li key={text} className="pl-1">{text}</li>)}
                      </ul>
                    );
                  })}
                </div>
                <a href="#policies" className="mt-5 inline-flex min-h-11 items-center text-burgundy underline underline-offset-4 lg:hidden">Back to top</a>
              </section>
            ))}
          </div>
        </div>
        <ClientCareContactBox contact={contact} title={contactTitle} note={contactNote} />
      </div>
    </div>
  );
}
