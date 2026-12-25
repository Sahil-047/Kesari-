import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import border from "@/assets/world/border.jpg";
import couple from "@/assets/world/couple.jpg";
import courtyard from "@/assets/world/courtyard.jpg";
import drape from "@/assets/world/drape.jpg";
import paisley from "@/assets/world/paisley.jpg";
import petals from "@/assets/world/petals.jpg";
import sprigs from "@/assets/world/sprigs.jpg";
import veil from "@/assets/world/veil.jpg";
import { str, worldSections, type PageContent } from "@/lib/cms/sections";
import { SHOP } from "@/lib/store/shopFont";
import { SOLID, TITLE } from "./look";

const PANEL = "flex flex-col items-center justify-center px-6 py-14 text-center lg:px-12 lg:py-16";

/** One of the page's own photographs, filling its place in the mosaic. */
function Still({ src, alt, sizes, className, position, first }: { src: StaticImageData; alt: string; sizes: string; className: string; position?: string; first?: boolean }) {
  return (
    <div className={`relative overflow-hidden bg-champagne ${className}`}>
      <Image src={src} alt={alt} fill sizes={sizes} preload={first} className="object-cover" style={position ? { objectPosition: position } : undefined} />
    </div>
  );
}

/** A panel with a heading and a text; one left blank in the Studio is left out. */
function Words({ title, body, className = "", children }: { title: string; body: string; className?: string; children?: ReactNode }) {
  return (
    <div className={`${PANEL} gap-6 ${className}`}>
      {title ? <h2 className={`${TITLE} whitespace-pre-line text-balance`}>{title}</h2> : null}
      {body ? <p className="max-w-[32rem] whitespace-pre-line text-balance text-lead leading-relaxed text-ink">{body}</p> : null}
      {children}
    </div>
  );
}

/**
 * The World of Kesari page: one fixed mosaic of photographs and coloured panels.
 * The photographs (src/assets/world) and their places never change and nothing
 * moves; only the words in the panels come from the Studio. On a computer the
 * photograph beside a long text grows with it, so no gap opens.
 */
export default function World({ page, marked }: { page: PageContent; marked?: boolean }) {
  const panels = new Map(worldSections(page.sections).map((s) => [s.type, s]));
  const t = (type: string, field: string) => str(panels.get(type)?.settings ?? {}, field).trim();
  const mark = (type: string) => (marked ? panels.get(type)?.id : undefined);

  return (
    <div className={`${SHOP} grid gap-1.5 p-1.5`}>
      <section
        data-section={mark("world-opening")}
        className="grid grid-cols-2 gap-1.5 lg:min-h-[max(36rem,calc(100svh-var(--announce-h)-var(--header-h)-0.75rem))] lg:grid-cols-[1fr_1.4fr_1fr]"
      >
        <Still src={veil} alt="A bride in a rose pink veil" sizes="(min-width: 1024px) 38vw, 50vw" first className="aspect-[3/4] lg:aspect-auto" />
        <div className={`${PANEL} order-last col-span-2 min-h-[24rem] bg-burgundy text-ivory lg:order-none lg:col-span-1`}>
          {t("world-opening", "eyebrow") ? <p className="mb-5 text-ui text-ivory/75">{t("world-opening", "eyebrow")}</p> : null}
          <h1 className="whitespace-pre-line text-balance text-display font-medium lg:text-[clamp(3.25rem,5.5vw,7rem)] leading-[1.02] tracking-[-0.02em]">{t("world-opening", "title")}</h1>
          {t("world-opening", "by") ? <p className="mt-9 text-lead text-ivory/75">{t("world-opening", "by")}</p> : null}
        </div>
        <Still src={drape} alt="An ivory saree with a sequinned blouse, seen from behind" sizes="(min-width: 1024px) 38vw, 50vw" first className="aspect-[3/4] lg:aspect-auto" />
      </section>

      <Still
        src={courtyard}
        alt="A burgundy anarkali at the fountain of a white courtyard"
        sizes="(min-width: 1024px) 100vw, 190vw"
        position="56% 60%"
        className="aspect-[4/5] sm:aspect-[3/2] lg:aspect-video"
      />

      <section data-section={mark("world-story")} className="grid gap-1.5 lg:min-h-[38.5vw] lg:grid-cols-[5fr_7fr]">
        <Words title={t("world-story", "title")} body={t("world-story", "body")} className="bg-champagne" />
        <Still src={petals} alt="An orange lehenga among rose petals" sizes="(min-width: 1024px) 60vw, 150vw" position="45% 50%" className="aspect-square sm:aspect-[3/2] lg:aspect-auto" />
      </section>

      <section data-section={mark("world-craft")} className="grid gap-1.5 lg:min-h-[49.5vw] lg:grid-cols-2">
        <Still src={paisley} alt="Gold paisley embroidery on violet silk, close up" sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-square lg:aspect-auto" />
        <div className="grid grid-cols-2 gap-1.5 lg:grid-rows-[1fr_auto]">
          <Words title={t("world-craft", "title")} body={t("world-craft", "body")} className="col-span-2" />
          <Still src={border} alt="A floral border on a dark green saree, close up" sizes="(min-width: 1024px) 25vw, 50vw" className="aspect-square" />
          <Still src={sprigs} alt="Gold sprigs embroidered on a rose pink lehenga, close up" sizes="(min-width: 1024px) 25vw, 50vw" className="aspect-square" />
        </div>
      </section>

      <section data-section={mark("world-closing")} className="grid gap-1.5 lg:min-h-[38.5vw] lg:grid-cols-[7fr_5fr]">
        <Still src={couple} alt="A bride and groom on the steps of a white house" sizes="(min-width: 1024px) 60vw, 150vw" position="72% 50%" className="aspect-square sm:aspect-[3/2] lg:aspect-auto" />
        <Words title={t("world-closing", "title")} body={t("world-closing", "body")} className="bg-champagne">
          {t("world-closing", "buttonLabel") ? (
            <Link href="/appointments" className={`${SOLID} mt-3`}>
              {t("world-closing", "buttonLabel")}
            </Link>
          ) : null}
        </Words>
      </section>
    </div>
  );
}
