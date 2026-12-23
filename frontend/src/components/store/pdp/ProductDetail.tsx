"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { QUIET, SOLID } from "@/components/store/sections/look";
import { ClockIcon, HeartIcon, WhatsAppIcon } from "@/components/store/icons";
import { useStore } from "@/context/StoreContext";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { nudge } from "@/lib/store/forms";
import { toast } from "@/lib/store/toast";
import { parseProductDetail } from "@/lib/productDetails";
import { SHOP } from "@/lib/store/shopFont";
import { MADE_TO_ORDER_WEEKS } from "@/lib/store/region";
import { whatsappLink } from "@/lib/store/site";
import {
  STATUS_LABEL,
  type Piece,
  type Size,
} from "@/lib/store/catalogue";
import DeliveryEstimate from "./DeliveryEstimate";
import Gallery from "./Gallery";
import SizeGuide from "./SizeGuide";

const SIZES: Size[] = ["XS", "S", "M", "L", "XL"];

const PLAIN =
  "inline-flex min-h-12 items-center justify-center gap-2 bg-champagne/45 px-4 text-[0.9375rem] text-burgundy transition-colors duration-300 hover:bg-champagne";
const LEGEND = "text-[0.9375rem] text-ink-muted";
/** A size or an option: filled when chosen. */
const pick = (on: boolean) =>
  `grid min-h-12 cursor-pointer place-items-center px-4 text-[1rem] transition-colors duration-300 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-burgundy ${
    on ? "bg-burgundy text-ivory" : "bg-champagne/45 hover:bg-champagne"
  }`;

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="acc bg-champagne/45">
      <summary className="px-4 text-[1rem] text-ink lg:px-5">{title}</summary>
      <div className="grid gap-2 px-4 pb-5 text-[1rem] leading-relaxed text-ink-muted lg:px-5">{children}</div>
    </details>
  );
}

function ProductDetailsAccordion({ details }: { details: string[] }) {
  const entries = [...new Set(details.map((detail) => detail.trim()).filter(Boolean))].map((detail) => ({ detail, ...parseProductDetail(detail) }));
  if (!entries.length) {
    return <Fold title="Product details"><p>Please contact our team for product details.</p></Fold>;
  }

  const isCare = (label: string) => /^care(?: instructions?)?$/i.test(label);
  const specifications = entries.filter(({ label }) => !isCare(label));
  const care = entries.filter(({ label }) => isCare(label));

  return (
    <Fold title="Product details">
      <div className="grid gap-4 rounded-lg border border-hairline bg-ivory p-4 text-[0.9375rem] leading-relaxed text-ink">
        {specifications.length ? (
          <dl className="grid gap-2.5">
            {specifications.map(({ detail, label, value }) => (
              <div key={detail} className={label ? "grid grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)] items-baseline gap-4" : ""}>
                <dt className={label ? "break-words text-ink-muted" : "sr-only"}>{label || "Detail"}</dt>
                <dd className={label ? "break-words text-right font-medium" : "break-words"}>{value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        {care.length ? (
          <div className={`grid gap-2 ${specifications.length ? "border-t border-hairline pt-4" : ""}`}>
            <h2 className="text-[0.8125rem] font-medium uppercase tracking-wide">Care instructions</h2>
            {care.map(({ detail, value }) => <p key={detail}>{value}</p>)}
          </div>
        ) : null}
      </div>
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
  const [needSize, setNeedSize] = useState(false);

  const base = piece.priceOptions.find((o) => o.id === option)?.price ?? piece.price;
  const total = base + piece.addOns.filter((a) => addOns.includes(a.id)).reduce((n, a) => n + a.price, 0);
  const ready = piece.status === "ready";
  const primaryLabel = ready ? "Add to bag" : "Request this piece";
  const addedLabel = ready ? "Added. View bag" : "Request added. View bag";

  const whatsapp = whatsappLink(
    contact.whatsapp,
    `Hello Kesari, I would like to ask about the ${piece.name}${piece.code ? ` (${piece.code})` : ""}${size ? `, size ${size}` : ""}.`,
  );

  const onPrimary = () => {
    if (!size) {
      setNeedSize(true);
      const picker = document.getElementById("size-picker");
      picker?.scrollIntoView({ behavior: "smooth", block: "center" });
      nudge(picker);
      toast.error("Please choose a size first.");
      return;
    }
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
    toast.success(`${piece.name}, ${size === "Custom" ? "custom size" : `size ${size}`}, is in your bag.`, {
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

  // With sizes switched on in the Studio, a size with none in stock is not offered, nor is custom sizing when it is off.
  const stock = piece.sizing?.enabled ? piece.sizing : undefined;
  const custom = stock?.allowCustom ?? true;
  const inStock = stock ? SIZES.filter((s) => stock.stock.some((x) => x.size === s && x.quantity > 0)) : SIZES;
  // Never a page without a single size to choose.
  const sizes = inStock.length || custom ? inStock : SIZES;

  const choose = (s: Size | "Custom") => {
    setSize(s);
    if (needSize) toast.clearErrors();
    setNeedSize(false);
    setAdded(false);
  };
  const paragraphs = piece.description.split(/\r\n|\r|\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      <div className={`${SHOP} grid pb-20 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:pb-28 lg:pl-1.5`}>
        <Gallery images={piece.images} wide={piece.wide} name={piece.name} />

        <div
          ref={panel}
          className="follow-header self-start px-4 pt-7 lg:sticky lg:top-[min(var(--header-offset),calc(100svh-var(--panel-h,0px)))] lg:px-10 lg:pb-8 lg:pt-8 xl:px-14"
        >
          {category || collection ? (
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-baseline gap-x-1.5 text-[0.8125rem] font-medium uppercase tracking-wide text-ink-muted">
              {category ? (
                <Link href={`/shop/${piece.category}`} className="transition-colors duration-300 hover:text-rose">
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
            <h1 className="min-w-0 text-balance text-[2rem] font-normal leading-tight tracking-[-0.025em] text-ink">{piece.name}</h1>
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
          <p className="mt-2 text-[1.5rem] font-normal tabular-nums text-ink">{price(total)}</p>
          {region.currency !== "INR" ? <p className="mt-1 text-[0.875rem] text-ink-muted">You will be billed in Indian rupees.</p> : null}
          {piece.status ? (
            <p className={`mt-2 inline-flex rounded-full bg-champagne/55 px-3 py-1 text-[0.875rem] font-medium leading-none ${ready ? "text-burgundy" : "text-ink-muted"}`}>
              {STATUS_LABEL[piece.status]}
            </p>
          ) : null}

          {paragraphs.length ? (
            <div className="mt-5 grid gap-4 text-[1rem] leading-relaxed text-ink">
              {paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          ) : null}

          {piece.status ? (
            <p className="mt-8 flex items-start gap-2.5 text-[1rem] font-medium leading-snug text-ink">
              <ClockIcon className="mt-0.5 h-5 w-5 shrink-0 text-ink-muted" />
              <span>
                {ready
                  ? `Estimated transit: ${region.readyDays.join("–")} working days after dispatch`
                  : `Estimated production: ${MADE_TO_ORDER_WEEKS.join("–")} weeks`}
              </span>
            </p>
          ) : null}

          {/* Price options (e.g. saree with blouse) */}
          {piece.priceOptions.length ? (
            <fieldset className="mt-7">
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

          <fieldset id="size-picker" className="mt-5 scroll-mt-32">
            <legend className="sr-only">Size</legend>
            <div className="flex items-center justify-between">
              <span aria-hidden className={LEGEND}>
                Size
              </span>
              <button type="button" onClick={() => setGuide(true)} className={QUIET}>
                Size guide
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {sizes.map((s) => (
                <label key={s} className={pick(size === s)}>
                  <input type="radio" name="size" value={s} checked={size === s} onChange={() => choose(s)} className="sr-only" />
                  {s}
                </label>
              ))}
              {custom ? (
                <label className={`col-span-5 ${pick(size === "Custom")}`}>
                  <input type="radio" name="size" value="Custom" checked={size === "Custom"} onChange={() => choose("Custom")} className="sr-only" />
                  Custom size
                </label>
              ) : null}
            </div>
            {size === "Custom" ? (
              <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-muted">
                The atelier will take your measurements over video after you {ready ? "order" : "request the piece"}.
              </p>
            ) : null}
            {needSize ? (
              <p className="field-problem mt-3 text-[0.9375rem] text-rose">
                {custom ? "Please choose a size, or Custom size." : "Please choose a size."}
              </p>
            ) : null}
          </fieldset>

          {piece.addOns.length ? (
            <fieldset className="mt-6">
              <legend className={`mb-2.5 ${LEGEND}`}>Add to the look</legend>
              <div className="grid gap-1.5">
                {piece.addOns.map((a) => (
                  <label key={a.id} className="flex min-h-12 cursor-pointer items-center gap-3 bg-champagne/45 px-4 text-[1rem] transition-colors duration-300 hover:bg-champagne">
                    <input
                      type="checkbox"
                      checked={addOns.includes(a.id)}
                      onChange={() => (setAddOns((v) => (v.includes(a.id) ? v.filter((x) => x !== a.id) : [...v, a.id])), setAdded(false))}
                      className="h-4 w-4 accent-[var(--burgundy)]"
                    />
                    {a.name} <span className="ml-auto tabular-nums text-ink-muted">{price(a.price)}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          <div className="mt-6 grid grid-cols-2 gap-1.5">
            {/* On a phone the bar at the bottom of the screen has this button. */}
            {added ? (
              <Link href="/bag" className={`col-span-2 max-lg:hidden ${SOLID}`}>
                {addedLabel}
              </Link>
            ) : (
              <button type="button" onClick={onPrimary} className={`col-span-2 max-lg:hidden ${SOLID}`}>
                {primaryLabel}
              </button>
            )}
            {whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noreferrer" className={PLAIN}>
                <WhatsAppIcon className="h-4 w-4" /> WhatsApp
              </a>
            ) : (
              <Link href="/client-care" className={PLAIN}>
                Client care
              </Link>
            )}
            <Link href="/appointments" className={PLAIN}>
              Book a sitting
            </Link>
          </div>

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
              <Link href="/client-care#care" className={QUIET}>
                Garment Care Guide
              </Link>
            </Fold>
            <Fold title="Shipping and returns">
              <p>Complimentary shipping within India. International shipping is available to selected destinations, with applicable duties and taxes payable by the customer unless stated otherwise.</p>
              <p>
                {piece.status === null && size !== "Custom"
                  ? "Please contact our team to confirm the return and exchange terms for this piece."
                  : ready && size !== "Custom"
                    ? "Eligible ready-to-ship pieces may be considered for exchange or store credit, subject to inspection and approval."
                    : "Made-to-order and customised pieces are generally final sale, except for verified defects or where applicable law requires otherwise."}{" "}
                Please report exchange requests or product issues within 48 hours of delivery.
              </p>
              <Link href="/client-care#returns" className={QUIET}>
                Return &amp; Exchange Policy
              </Link>
            </Fold>
          </div>
        </div>
      </div>

      {/* Phone: the order button stays at the bottom of the screen. */}
      <div className={`${SHOP} pdp-sticky fixed inset-x-0 bottom-0 z-30 flex gap-1.5 bg-ivory px-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] pt-1.5 shadow-[0_-8px_30px_-12px_rgba(42,33,30,0.25)] lg:hidden`}>
        {added ? (
          <Link href="/bag" className={`flex-1 ${SOLID}`}>
            {addedLabel}
          </Link>
        ) : (
          <button type="button" onClick={onPrimary} className={`flex-1 !justify-between !px-5 ${SOLID}`}>
            <span>{primaryLabel}</span>
            <span className="tabular-nums">{price(total)}</span>
          </button>
        )}
      </div>

      {guide ? <SizeGuide menswear={menswear} onClose={() => setGuide(false)} /> : null}
    </>
  );
}
