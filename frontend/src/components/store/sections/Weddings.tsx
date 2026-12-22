import ListingPage from "@/components/store/ListingPage";
import { mediaUrl, str, type PageContent, type Section } from "@/lib/cms/sections";
import type { Catalogue } from "@/lib/store/catalogue";
import { railPieces } from "./editorial";
import Sections from "./Sections";
import VideoBanner from "./VideoBanner";

/**
 * The Weddings page, in the manner of the shop: film, the outfits under the
 * page's title, then the sitting. The film and the first
 * product showcase always open the page; everything else keeps its Studio order.
 * A "Message with button" saved here earlier is not shown: the page no longer has one.
 */
export default function Weddings({
  page,
  cat,
  marked,
  film,
}: {
  page: PageContent;
  cat: Catalogue;
  marked?: boolean;
  /** Plays at the top until the page has a video or photo of its own. */
  film?: string;
}) {
  const isFilm = (s: Section) => s.type === "video-banner";
  const films = page.sections.filter(isFilm);
  const unset = films.every((s) => s.enabled && !mediaUrl(s.settings, "video") && !mediaUrl(s.settings, "image"));
  const lead = page.sections.find((s) => s.enabled && s.type === "product-rail" && railPieces(s, cat).length > 0);
  const rest = page.sections.filter((s) => !isFilm(s) && s !== lead && s.type !== "cta");
  const more = lead && moreLink(lead, cat);
  return (
    <>
      {film && unset ? <VideoBanner video={film} /> : <Sections page={{ sections: films }} cat={cat} marked={marked} />}
      {lead ? (
        <div data-section={marked ? lead.id : undefined}>
          <ListingPage title={str(lead.settings, "title") || "Weddings"} lockCategory pieces={railPieces(lead, cat)} more={more} />
        </div>
      ) : null}
      <Sections page={{ sections: rest }} cat={cat} marked={marked} titled={Boolean(lead)} />
    </>
  );
}

/** The showcase's own link, unless it filters by an occasion that no piece has. */
function moreLink(s: Section, cat: Catalogue) {
  const label = str(s.settings, "linkLabel");
  const href = str(s.settings, "linkHref");
  if (!label || !href) return undefined;
  const occasion = new URLSearchParams(href.split("?")[1]).get("occasion");
  return occasion && !cat.pieces.some((p) => p.occasions.includes(occasion)) ? undefined : { href, label };
}
