"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { QUIET, SOLID } from "@/components/store/sections/look";
import { ClockIcon, HeartIcon, WhatsAppIcon } from "@/components/store/icons";
import { useStore } from "@/context/StoreContext";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { toast } from "@/lib/store/toast";
import { SHOP } from "@/lib/store/shopFont";
import { MADE_TO_ORDER_WEEKS, formatMoney } from "@/lib/store/region";
import { whatsappLink } from "@/lib/store/site";
import AvailabilityLabel from "../AvailabilityLabel";
import Price from "../Price";
import { chosenPrice, shopPath, type Piece, type Size } from "@/lib/store/catalogue";
import DeliveryEstimate from "./DeliveryEstimate";
import Gallery from "./Gallery";
import ProductInfo from "./ProductInfo";
import SizeGuide from "./SizeGuide";

const SIZES: Size[] = ["XS", "S", "M", "L", "XL"];

const LEGEND = "text-ui font-medium text-ink";
const SECONDARY = "action inline-flex min-h-12 items-center justify-center gap-2 border border-burgundy px-4 py-2 text-center text-ui font-semibold text-burgundy transition-colors duration-300 hover:bg-burgundy hover:text-ivory";
const PRIMARY = `${SOLID} gap-2 py-2 text-center`;
/** A size or an option: filled when chosen. */
const pick = (on: boolean) =>
  `grid min-h-12 cursor-pointer place-items-center border px-1 py-2 text-center text-body transition-colors duration-300 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-burgundy ${
    on ? "border-burgundy bg-burgundy text-ivory" : "border-hairline hover:border-burgundy hover:bg-champagne/40"
  }`;

/** Product page: photographs on the left, everything to decide and order on the right. Related pieces are rendered by the page. */
export default function ProductDetail({ piece }: { piece: Piece }) {
  const { price, region, addToBag, isSaved, toggleWishlist } = useStore();
  const { contact, productPage } = useSite();
  const cat = useCatalogue();
  const collection = piece.collection ? cat.collection(piece.collection) : undefined;
  const category = cat.category(piece.category);
  // Men's size guide for any category in the Menswear department (Kurta Sets, Sherwani…).
  const menswear = category?.gender === "men";

  const sizeTable = menswear ? productPage.sizes.men : productPage.sizes.women;
  const sizeLink = productPage.words.sizeLink || "View Size Guide";

  const [option, setOption] = useState(piece.priceOptions[0]?.id);
  const [size, setSize] = useState<Size | "Custom" | null>(null);
  const [addOns, setAddOns] = useState<string[]>([]);
  const [guide, setGuide] = useState(false);
  const [added, setAdded] = useState(false);

  const { price: total, was } = chosenPrice(piece, piece.priceOptions.find((o) => o.id === option)?.label, piece.addOns.filter((a) => addOns.includes(a.id)).map((a) => a.name)) ?? piece;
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

  // A panel taller than the screen scrolls to its end, then stays; a shorter one stays under the header.
  const panel = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const bar = actions.current;
    const root = el.ownerDocument.documentElement;
    const ro = new ResizeObserver(() => {
      el.style.setProperty("--panel-h", `${el.offsetHeight}px`);
      // Custom type sizes can wrap a mobile action onto two or more lines.
      if (bar) root.style.setProperty("--pdp-bar-h", `${bar.offsetHeight}px`);
    });
    ro.observe(el);
    if (bar) ro.observe(bar);
    return () => {
      ro.disconnect();
      root.style.removeProperty("--pdp-bar-h");
    };
  }, []);

  const choose = (s: Size | "Custom") => {
    setSize(s);
    setAdded(false);
  };
  const paragraphs = piece.description.split(/\r\n|\r|\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <div className={`${SHOP} grid pb-[calc(var(--pdp-bar-h,7rem)+1.25rem)] lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:pb-28 lg:pl-1.5`}>
        <Gallery images={piece.images} wide={piece.wide} name={piece.name} />

        <div
          ref={panel}
          className="pdp-panel follow-header min-w-0 self-start px-5 pt-7 [overflow-wrap:anywhere] lg:sticky lg:top-[min(var(--header-offset),calc(100svh-var(--panel-h,0px)))] lg:px-8 lg:pb-8 lg:pt-9 xl:px-12 2xl:px-14"
        >
          {category || collection ? (
            <nav aria-label="Breadcrumb" className="pdp-meta flex flex-wrap items-baseline gap-x-3 text-fine font-medium uppercase tracking-[0.13em] text-gold-deep">
              {category ? (
                <Link href={shopPath(category.gender, category.slug)} className="transition-colors duration-300 hover:text-rose">
                  {category.label}
                </Link>
              ) : null}
              {category && collection ? <span aria-hidden className="inline-block h-px w-6 self-center bg-gold" /> : null}
              {collection ? (
                <Link href={`/collections/${collection.slug}`} className="transition-colors duration-300 hover:text-rose">
                  {collection.name}
                </Link>
              ) : null}
            </nav>
          ) : null}
          <div className="mt-3 flex items-start justify-between gap-4">
            <h1 className="piece-name min-w-0 text-balance text-h3 font-medium leading-tight tracking-[-0.025em] text-burgundy">{piece.name}</h1>
            <button
              type="button"
              onClick={() => toggleWishlist(piece.slug)}
              aria-pressed={saved}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              className={`-mt-0.5 grid h-11 w-11 shrink-0 place-items-center transition-colors duration-300 ${saved ? "text-rose" : "text-ink hover:text-rose"}`}
            >
              <HeartIcon filled={saved} className="h-6 w-6" />
            </button>
          </div>
          <Price now={total} was={was} className="mt-2 text-h4 font-medium text-ink" />
          {total && region.currency !== "INR" ? <p className="pdp-meta mt-1 text-meta text-ink-muted">You will be billed in Indian rupees.</p> : null}
          <div className="pdp-status mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 empty:hidden [&>span]:mt-0">
            <AvailabilityLabel status={piece.status} />
            {piece.status ? (
              <p className="flex items-start gap-2 text-ui leading-snug text-ink-muted">
                <ClockIcon className="mt-px h-[1.125rem] w-[1.125rem] shrink-0 text-ink-muted" />
                <span>
                  {ready
                    ? `Estimated transit: ${region.readyDays.join("–")} working days after dispatch`
                    : `Estimated production: ${MADE_TO_ORDER_WEEKS.join("–")} weeks`}
                </span>
              </p>
            ) : null}
          </div>

          {paragraphs.length ? (
            <div className="pdp-description mt-5 grid gap-3 border-t border-hairline pt-5 text-pretty text-body font-normal leading-relaxed text-ink">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          ) : null}

          {/* Price options (e.g. saree with blouse) */}
          {piece.priceOptions.length ? (
            <fieldset className="mt-6 min-w-0">
              <legend className={`mb-2.5 ${LEGEND}`}>Option</legend>
              <div className="flex flex-wrap gap-1.5">
                {piece.priceOptions.map((o) => (
                  <label key={o.id} className={`${pick(option === o.id)} px-4!`}>
                    <input type="radio" name="option" value={o.id} checked={option === o.id} onChange={() => (setOption(o.id), setAdded(false))} className="sr-only" />
                    <span>
                      {o.label}, {price(o.price)}
                      {o.was ? <s className="ml-1.5 text-[0.85em] opacity-70">{price(o.was)}</s> : null}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {sizing ? (
            <fieldset id="size-picker" aria-labelledby="size-label" className="mt-4 min-w-0 scroll-mt-32">
              <div className="mb-1 flex flex-wrap items-center justify-between gap-x-3">
                <span id="size-label" className={LEGEND}>
                  Size
                </span>
                {sizeTable.length > 1 ? (
                  <button type="button" onClick={() => setGuide(true)} className={`pdp-info ${QUIET} underline underline-offset-4`}>
                    {sizeLink}
                  </button>
                ) : null}
              </div>
              <div className="grid grid-cols-5 gap-2">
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
            <fieldset className="mt-6 min-w-0">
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

          <div className="pdp-delivery mt-6 grid gap-1.5">
            <DeliveryEstimate status={piece.status} />
          </div>
          <ProductInfo piece={piece} custom={size === "Custom"} enquiry={enquiry} />

          <Link href="/appointments" className={`pdp-consult mt-6 w-full ${SECONDARY}`}>
            Book a Private Consultation
          </Link>

          <div ref={actions} className="pdp-sticky grid gap-2.5 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:bg-ivory max-lg:px-1.5 max-lg:pt-1.5 max-lg:pb-[max(0.375rem,env(safe-area-inset-bottom))] max-lg:shadow-[0_-8px_30px_-12px_rgba(42,33,30,0.25)] lg:mt-2.5">
            {canAdd && (added ? (
              <Link href="/bag" className={PRIMARY}>Added. View bag</Link>
            ) : (
              <button type="button" onClick={onPrimary} className={`${PRIMARY} max-lg:!justify-between max-lg:!px-5`}>
                Add to Cart
                <span className="tabular-nums lg:hidden">{price(total)}</span>
              </button>
            ))}
            {enquiry ? (
              <a
                href={enquiry}
                target="_blank"
                rel="noreferrer"
                className={canAdd ? SECONDARY : PRIMARY}
                ref={(anchor) => {
                  if (!anchor) return;
                  const productUrl = new URL(`/product/${piece.slug}`, window.location.origin);
                  anchor.href = enquiry + encodeURIComponent(`\n${productUrl}`);
                }}
              >
                <WhatsAppIcon className="h-4 w-4" /> Enquire About This Product
              </a>
            ) : (
              <Link href="/client-care" className={canAdd ? SECONDARY : PRIMARY}>Enquire About This Product</Link>
            )}
          </div>
        </div>
      </div>

      {guide ? <SizeGuide title={productPage.words.sizeTitle || "Size guide"} table={sizeTable} note={productPage.words.sizeNote} menswear={menswear} onClose={() => setGuide(false)} /> : null}
    </>
  );
}
