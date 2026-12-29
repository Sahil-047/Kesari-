"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { QUIET, SOLID } from "@/components/store/sections/look";
import { ClockIcon, HeartIcon, WhatsAppIcon } from "@/components/store/icons";
import { useStore } from "@/context/StoreContext";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { toast } from "@/lib/store/toast";
import { sortDetails } from "@/lib/productDetails";
import { SHOP } from "@/lib/store/shopFont";
import { MADE_TO_ORDER_WEEKS, formatMoney } from "@/lib/store/region";
import { whatsappLink } from "@/lib/store/site";
import AvailabilityLabel from "../AvailabilityLabel";
import { shopPath, type Piece, type Size } from "@/lib/store/catalogue";
import DeliveryEstimate from "./DeliveryEstimate";
import Gallery from "./Gallery";
import SizeGuide from "./SizeGuide";

const SIZES: Size[] = ["XS", "S", "M", "L", "XL"];

const LEGEND = "text-ui text-ink-muted";
/** A size or an option: filled when chosen. */
const pick = (on: boolean) =>
  `grid min-h-12 cursor-pointer place-items-center px-4 text-body transition-colors duration-300 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-burgundy ${
    on ? "bg-burgundy text-ivory" : "bg-champagne/45 hover:bg-champagne"
  }`;

function Fold({ title, children, lines = false }: { title: string; children: ReactNode; lines?: boolean }) {
  return (
    <details className="acc bg-champagne/45">
      <summary className="px-4 text-body text-ink lg:px-5">{title}</summary>
      <div className={`grid px-4 text-body leading-relaxed text-ink-muted lg:px-5 ${lines ? "pb-2" : "gap-2 pb-5"}`}>{children}</div>
    </details>
  );
}

/** One line of the details: its name at the left, what it is beside it. */
function DetailLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-baseline gap-x-5 border-t border-hairline py-3">
      <dt className="break-words text-ui leading-snug text-ink-muted">{label}</dt>
      <dd className="grid gap-1 break-words font-medium leading-snug text-ink">{children}</dd>
    </div>
  );
}

/** The Studio's free text, sorted into named lines, then loose notes, then care. */
function ProductDetailsAccordion({ details }: { details: string[] }) {
  const { groups, notes, care } = sortDetails(details);
  if (!groups.length && !notes.length && !care.length) {
    return <Fold title="Product details"><p>Please contact our team for product details.</p></Fold>;
  }
  return (
    <Fold title="Product details" lines>
      {groups.map((group, i) => (
        <div key={i} className={i ? "mt-3" : ""}>
          {group.title ? <h2 className="pb-2 text-ui font-semibold text-burgundy">{group.title}</h2> : null}
          <dl>
            {group.rows.map((row) => (
              <DetailLine key={`${row.label}:${row.value}`} label={row.label}>{row.value}</DetailLine>
            ))}
          </dl>
        </div>
      ))}
      {notes.length ? (
        <ul className="grid list-disc gap-1.5 border-t border-hairline py-3 pl-4 leading-snug text-ink marker:text-gold">
          {notes.map((note) => <li key={note} className="break-words pl-1">{note}</li>)}
        </ul>
      ) : null}
      {care.length ? (
        <dl>
          <DetailLine label="Care">{care.map((line) => <span key={line}>{line}</span>)}</DetailLine>
        </dl>
      ) : null}
    </Fold>
  );
}

/** Product page: photographs on the left, everything to decide and order on the right. Related pieces are rendered by the page. */
export default function ProductDetail({ piece }: { piece: Piece }) {
  const { price, region, addToBag, isSaved, toggleWishlist } = useStore();
  const { contact } = useSite();
  const cat = useCatalogue();
  const collection = piece.collection ? cat.collection(piece.collection) : undefined;
  const category = cat.category(piece.category);
  // Men's size guide for any category in the Menswear department (Kurta Sets, Sherwani…).
  const menswear = category?.gender === "men";

  const [option, setOption] = useState(piece.priceOptions[0]?.id);
  const [size, setSize] = useState<Size | "Custom" | null>(null);
  const [addOns, setAddOns] = useState<string[]>([]);
  const [guide, setGuide] = useState(false);
  const [added, setAdded] = useState(false);

  const base = piece.priceOptions.find((o) => o.id === option)?.price ?? piece.price;
  // Without a price the whole piece is on request: never show the add-ons alone as its price.
  const total = base && base + piece.addOns.filter((a) => addOns.includes(a.id)).reduce((n, a) => n + a.price, 0);
  const ready = piece.status === "ready";
  // Sizes show only when the Studio offers them for this piece; a size with no stock stays, for enquiries.
  const sizing = piece.sizing?.enabled ? piece.sizing : undefined;
  const canAdd = Boolean(size && size !== "Custom" && sizing?.stock?.some((row) => row.size === size && row.quantity > 0));
  const enquiry = whatsappLink(
    contact.whatsapp,
    `Hello Kesari, I would like to enquire about ${piece.name}${size ? `, size ${size}` : ""}.`,
  );

  const onPrimary = () => {
    if (!canAdd || !size || size === "Custom") return;
    const optionLabel = [
      piece.priceOptions.find((o) => o.id === option)?.label,
      ...piece.addOns.filter((a) => addOns.includes(a.id)).map((a) => `+ ${a.name}`),
    ]
      .filter(Boolean)
      .join(" ");
    addToBag({
      slug: piece.slug,
      size,
      option: optionLabel || undefined,
      choice: piece.priceOptions.find((o) => o.id === option)?.label,
      addOns: piece.addOns.filter((a) => addOns.includes(a.id)).map((a) => a.name),
      price: total,
    });
    setAdded(true);
    toast.success(`${piece.name}, size ${size}, is in your bag.`, {
      action: { label: "View bag", href: "/bag" },
    });
  };

  const saved = isSaved(piece.slug);
  const crafts = piece.crafts.map((c) => cat.craft(c)).filter(Boolean);

  // A panel taller than the screen scrolls to its end, then stays; a shorter one stays under the header.
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const ro = new ResizeObserver(() => el.style.setProperty("--panel-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const choose = (s: Size | "Custom") => {
    setSize(s);
    setAdded(false);
  };
  const paragraphs = piece.description.split(/\r\n|\r|\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <div className={`${SHOP} grid ${canAdd ? "pb-36" : "pb-20"} lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:pb-28 lg:pl-1.5`}>
        <Gallery images={piece.images} wide={piece.wide} name={piece.name} />

        <div
          ref={panel}
          className="follow-header self-start px-4 pt-7 lg:sticky lg:top-[min(var(--header-offset),calc(100svh-var(--panel-h,0px)))] lg:px-10 lg:pb-8 lg:pt-8 xl:px-14"
        >
          {category || collection ? (
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-baseline gap-x-1.5 text-fine font-medium uppercase tracking-wide text-ink-muted">
              {category ? (
                <Link href={shopPath(category.gender, category.slug)} className="transition-colors duration-300 hover:text-rose">
                  {category.label}
                </Link>
              ) : null}
              {category && collection ? <span aria-hidden>·</span> : null}
              {collection ? (
                <Link href={`/collections/${collection.slug}`} className="transition-colors duration-300 hover:text-rose">
                  {collection.name}
                </Link>
              ) : null}
            </nav>
          ) : null}
          <div className="mt-3 flex items-start justify-between gap-4">
            <h1 className="piece-name min-w-0 text-balance text-h3 font-medium leading-tight tracking-[-0.025em] text-ink">{piece.name}</h1>
            <button
              type="button"
              onClick={() => toggleWishlist(piece.slug)}
              aria-pressed={saved}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              className={`-mr-2.5 -mt-0.5 grid h-11 w-11 shrink-0 place-items-center transition-colors duration-300 ${saved ? "text-rose" : "text-ink hover:text-rose"}`}
            >
              <HeartIcon filled={saved} className="h-6 w-6" />
            </button>
          </div>
          <p className="price mt-2 text-h4 font-medium tabular-nums text-ink">{price(total)}</p>
          {total && region.currency !== "INR" ? <p className="mt-1 text-meta text-ink-muted">You will be billed in Indian rupees.</p> : null}
          <AvailabilityLabel status={piece.status} />
          {piece.status ? (
            <p className="mt-2 flex items-start gap-2 text-ui leading-snug text-ink">
              <ClockIcon className="mt-px h-[1.125rem] w-[1.125rem] shrink-0 text-ink-muted" />
              <span>
                {ready
                  ? `Estimated transit: ${region.readyDays.join("–")} working days after dispatch`
                  : `Estimated production: ${MADE_TO_ORDER_WEEKS.join("–")} weeks`}
              </span>
            </p>
          ) : null}

          {paragraphs.length ? (
            <div className="mt-6 grid gap-3 border-t border-hairline pt-6 text-pretty text-body font-normal leading-relaxed text-ink">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          ) : null}

          {/* Price options (e.g. saree with blouse) */}
          {piece.priceOptions.length ? (
            <fieldset className="mt-6">
              <legend className={`mb-2.5 ${LEGEND}`}>Option</legend>
              <div className="flex flex-wrap gap-1.5">
                {piece.priceOptions.map((o) => (
                  <label key={o.id} className={pick(option === o.id)}>
                    <input type="radio" name="option" value={o.id} checked={option === o.id} onChange={() => (setOption(o.id), setAdded(false))} className="sr-only" />
                    {o.label}, {price(o.price)}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {sizing ? (
            <fieldset id="size-picker" aria-labelledby="size-label" className="mt-4 scroll-mt-32">
              <div className="flex items-center justify-between">
                <span id="size-label" className={LEGEND}>
                  Size
                </span>
                <button type="button" onClick={() => setGuide(true)} className={QUIET}>
                  Size guide
                </button>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {SIZES.map((s) => (
                  <label key={s} className={pick(size === s)}>
                    <input type="radio" name="size" value={s} checked={size === s} onChange={() => choose(s)} className="sr-only" />
                    {s}
                  </label>
                ))}
                {sizing.allowCustom ? (
                  <label className={`col-span-5 ${pick(size === "Custom")}`}>
                    <input type="radio" name="size" value="Custom" checked={size === "Custom"} onChange={() => choose("Custom")} className="sr-only" />
                    Custom size
                  </label>
                ) : null}
              </div>
              {size === "Custom" ? (
                <p className="mt-3 text-ui leading-relaxed text-ink-muted">
                  Enquire about custom sizing to arrange a video measurement appointment.
                </p>
              ) : null}
            </fieldset>
          ) : null}

          {piece.addOns.length ? (
            <fieldset className="mt-6">
              <legend className={`mb-2.5 ${LEGEND}`}>Add to the look</legend>
              <div className="grid gap-1.5">
                {piece.addOns.map((a) => (
                  <label key={a.id} className="flex min-h-12 cursor-pointer items-center gap-3 bg-champagne/45 px-4 text-body transition-colors duration-300 hover:bg-champagne">
                    <input
                      type="checkbox"
                      checked={addOns.includes(a.id)}
                      onChange={() => (setAddOns((v) => (v.includes(a.id) ? v.filter((x) => x !== a.id) : [...v, a.id])), setAdded(false))}
                      className="h-4 w-4 accent-[var(--burgundy)]"
                    />
                    {a.name} <span className="ml-auto tabular-nums text-ink-muted">{formatMoney(a.price, region)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div className="mt-6 grid gap-1.5">
            <DeliveryEstimate status={piece.status} />
            <ProductDetailsAccordion details={piece.details ?? []} />
            {piece.craftsmanship?.trim() ? (
              <Fold title="Craftsmanship">
                <p className="whitespace-break-spaces [overflow-wrap:anywhere] text-ink">{piece.craftsmanship}</p>
              </Fold>
            ) : null}
            {crafts.length ? (
              <Fold title="Embroidery">
                {crafts.map((c) => (
                  <p key={c!.slug}>
                    <span className="text-burgundy">{c!.name}</span>
                    {c!.line ? `: ${c!.line}` : ""}
                  </p>
                ))}
              </Fold>
            ) : null}
            <Fold title="Care">
              <p>Professional dry cleaning is recommended for embroidered and embellished garments. Store in a clean, dry place away from direct sunlight, moisture and excessive heat, and follow the specific care instructions.</p>
              <Link href="/policies#care" className={QUIET}>
                Garment Care Guide
              </Link>
            </Fold>
            <Fold title="Shipping and returns">
              <p>Complimentary shipping within India. International shipping is available to selected destinations, with applicable duties and taxes payable by the customer unless stated otherwise.</p>
              <p>
                {region.code !== "IN"
                  ? "International orders are generally final sale, except for verified manufacturing defects, incorrect deliveries or where required by applicable law."
                  : piece.status === null && size !== "Custom"
                    ? "Please contact our team to confirm the return and exchange terms for this piece."
                    : ready && size !== "Custom"
                      ? "Eligible ready-to-ship pieces may be considered for exchange or store credit, subject to inspection, approval and availability."
                      : "Once production begins, made-to-order and customised pieces are final sale, except for verified defects or where required by applicable law."}{" "}
                Please report exchange requests or product issues within 48 hours of delivery.
              </p>
              <div className="flex flex-wrap gap-x-5">
                <Link href="/policies#shipping" className={QUIET}>Shipping Policy</Link>
                <Link href="/policies#returns" className={QUIET}>Return &amp; Exchange Policy</Link>
                <Link href="/policies#international" className={QUIET}>International Shipping, Customs &amp; Duties</Link>
              </div>
            </Fold>
          </div>

          <Link href="/appointments" className={`mt-6 w-full ${SOLID}`}>
            Book a Private Consultation
          </Link>

          <div className="pdp-sticky grid gap-2.5 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:bg-ivory max-lg:px-1.5 max-lg:pt-1.5 max-lg:pb-[max(0.375rem,env(safe-area-inset-bottom))] max-lg:shadow-[0_-8px_30px_-12px_rgba(42,33,30,0.25)] lg:mt-2.5">
            {canAdd && (added ? (
              <Link href="/bag" className={SOLID}>Added. View bag</Link>
            ) : (
              <button type="button" onClick={onPrimary} className={`${SOLID} max-lg:!justify-between max-lg:!px-5`}>
                Add to Cart
                <span className="tabular-nums lg:hidden">{price(total)}</span>
              </button>
            ))}
            {enquiry ? (
              <a
                href={enquiry}
                target="_blank"
                rel="noreferrer"
                className={SOLID}
                ref={(anchor) => {
                  if (!anchor) return;
                  const productUrl = new URL(`/product/${piece.slug}`, window.location.origin);
                  anchor.href = enquiry + encodeURIComponent(`\n${productUrl}`);
                }}
              >
                <WhatsAppIcon className="h-4 w-4" /> Enquire About This Product
              </a>
            ) : (
              <Link href="/client-care" className={SOLID}>Enquire About This Product</Link>
            )}
          </div>
        </div>
      </div>

      {guide ? <SizeGuide menswear={menswear} onClose={() => setGuide(false)} /> : null}
    </>
  );
}
