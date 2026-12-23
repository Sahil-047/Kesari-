import Link from "next/link";
import { mediaUrl, str, type PageContent, type Section } from "@/lib/cms/sections";
import type { Catalogue } from "@/lib/store/catalogue";
import { SHOP } from "@/lib/store/shopFont";
import { QUIET } from "./look";
import Sections from "./Sections";
import VideoBanner from "./VideoBanner";

const isFilm = (s: Section) => s.type === "video-banner";

/**
 * The World of Kesari page, in the manner of the shop: a wide opening picture,
 * the house's line in very large type with its story, then photographs beside text.
 * The story section holds two photographs (workshop, designer). The first
 * opens the page until a video is added; the second stands beside the first
 * "Photo with text" that has no photo of its own.
 */
export default function World({ page, cat, marked }: { page: PageContent; cat: Catalogue; marked?: boolean }) {
  const shown = page.sections.filter((s) => s.enabled);
  const films = shown.filter((s) => isFilm(s) && (mediaUrl(s.settings, "video") || mediaUrl(s.settings, "image")));
  const story = shown.find((s) => s.type === "world");
  const photo = (key: string) => (story ? cat.photo(mediaUrl(story.settings, key)) : "");
  const [opening, second] = [photo("atelier"), photo("portrait")].filter(Boolean);

  const bare = shown.find((s) => s.type === "image-with-text" && !cat.photo(mediaUrl(s.settings, "image")));
  const rest = shown
    .filter((s) => !isFilm(s) && s !== story)
    .map((s) => (s === bare && second ? { ...s, settings: { ...s.settings, image: second } } : s));

  return (
    <>
      {films.length ? (
        <Sections page={{ sections: films }} cat={cat} marked={marked} />
      ) : opening && story ? (
        <div data-section={marked ? story.id : undefined}>
          <VideoBanner image={opening} focus="top" />
        </div>
      ) : null}
      {story ? (
        <div data-section={marked ? story.id : undefined}>
          <Story s={story} />
        </div>
      ) : null}
      <Sections page={{ sections: rest }} cat={cat} marked={marked} titled={Boolean(story)} />
    </>
  );
}

/** The house's line, as large as the page allows, and its story at the right. */
function Story({ s }: { s: Section }) {
  const st = s.settings;
  const eyebrow = str(st, "eyebrow");
  const by = str(st, "attribution");
  const link = str(st, "linkLabel");
  return (
    <section aria-labelledby={`${s.id}-t`} className={`${SHOP} grid gap-x-1.5 gap-y-9 px-4 py-14 lg:grid-cols-2 lg:items-end lg:px-5 lg:py-24`}>
      <div>
        {eyebrow ? <p className="text-[0.9375rem] text-ink-muted">{eyebrow}</p> : null}
        <h1 id={`${s.id}-t`} className="mt-3 text-balance text-[clamp(2.9rem,7.2vw,8.5rem)] font-medium leading-[1] tracking-[-0.02em] text-burgundy">
          {str(st, "quote")}
        </h1>
      </div>
      <div className="lg:pb-2 lg:pl-16 xl:pl-24">
        <p className="max-w-[34rem] text-pretty text-[1.1875rem] leading-relaxed text-ink">{str(st, "body")}</p>
        {by ? <p className="mt-5 text-[0.9375rem] text-ink-muted">{by}</p> : null}
        {link ? (
          <Link href={str(st, "linkHref", "/shop")} className={`mt-3 ${QUIET}`}>
            {link}
          </Link>
        ) : null}
      </div>
    </section>
  );
}
