"use client";

import Link from "next/link";
import { useState } from "react";
import { HeartIcon, WhatsAppIcon } from "@/components/store/icons";
import { useStore } from "@/context/StoreContext";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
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

/** Product detail page, numbered per the concept wireframe (1–11; 12 is rendered by the page). */
export default function ProductDetail({ piece }: { piece: Piece }) {
  const { price, addToBag, isSaved, toggleWishlist } = useStore();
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

  const whatsapp = whatsappLink(
    contact.whatsapp,
    `Hello Kesari, I would like to ask about the ${piece.name} (${piece.code})${size ? `, size ${size}` : ""}.`,
  );

  const onPrimary = () => {
    if (!size) {
      setNeedSize(true);
      document.getElementById("size-picker")?.scrollIntoView({ behavior: "smooth", block: "center" });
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
  };

  const saved = isSaved(piece.slug);
  const crafts = piece.crafts.map((c) => cat.craft(c)).filter(Boolean);

  return (
    <>
      <div className="container-x grid gap-8 pb-16 pt-0 lg:grid-cols-12 lg:gap-12 lg:pb-24 lg:pt-8">
        <div className="lg:col-span-7">
          <div className="follow-header lg:sticky lg:top-[calc(var(--header-offset)+1.5rem)]">
            <Gallery images={piece.images} name={piece.name} />
          </div>
        </div>

        <div className="lg:col-span-5">
          {/* 3 · Name, collection, price */}
          <nav aria-label="Breadcrumb" className="text-[0.8rem] text-ink-muted">
            <Link href={`/shop/${piece.category}`} className="hover:text-rose">
              {category?.label}
            </Link>
            {collection ? (
              <>
                {" · "}
                <Link href={`/collections/${collection.slug}`} className="hover:text-rose">
                  {collection.name}
                </Link>
              </>
            ) : null}
          </nav>
          <div className="mt-3 flex items-start justify-between gap-4">
            <h1 className="display text-[2.4rem] lg:text-[3.2rem]">{piece.name}</h1>
            <button
              type="button"
              onClick={() => toggleWishlist(piece.slug)}
              aria-pressed={saved}
              aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
              className={`-mr-2 mt-1 grid h-11 w-11 shrink-0 place-items-center ${saved ? "text-rose" : "text-ink hover:text-rose"}`}
            >
              <HeartIcon filled={saved} className="h-6 w-6" />
            </button>
          </div>
          <p className="mt-2 text-[1.25rem] text-ink">{price(total)}</p>
          <p className="mt-1 text-xs text-ink-muted">
            {total !== base ? "Including selected add-ons. " : ""}
            Prices shown in your chosen currency; billed in INR.
          </p>

          {/* 4 · Status chip */}
          <div className="mt-5 flex items-center gap-3">
            <span className="chip" data-status={piece.status}>
              {STATUS_LABEL[piece.status]}
            </span>
            <span className="text-sm text-ink-muted">
              {ready ? "In the atelier, ready to dispatch." : "Cut and embroidered to your measurements."}
            </span>
          </div>

          <p className="mt-6 text-[1.02rem] leading-relaxed text-ink">{piece.description}</p>

          {/* Price options (e.g. saree with blouse) */}
          {piece.priceOptions.length ? (
            <fieldset className="mt-7">
              <legend className="field-label mb-3">Option</legend>
              <div className="flex flex-wrap gap-2">
                {piece.priceOptions.map((o) => (
                  <label key={o.id} className={`cursor-pointer border px-4 py-2.5 text-[0.95rem] transition-colors ${option === o.id ? "border-burgundy bg-burgundy text-ivory" : "border-hairline hover:border-burgundy"}`}>
                    <input type="radio" name="option" value={o.id} checked={option === o.id} onChange={() => setOption(o.id)} className="sr-only" />
                    {o.label} · {price(o.price)}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}

          {/* 5 · Fabric and colour: each row only when the product has it (both are optional) */}
          {piece.fabrics.length || piece.colour ? (
            <dl className="mt-7 grid grid-cols-[6.5rem_1fr] gap-y-2 border-y border-hairline py-4 text-[0.95rem]">
              {piece.fabrics.length ? (
                <>
                  <dt className="field-label self-center">Fabric</dt>
                  <dd>{piece.fabrics.join(", ")}</dd>
                </>
              ) : null}
              {piece.colour ? (
                <>
                  <dt className="field-label self-center">Colour</dt>
                  <dd>{piece.colour}</dd>
                </>
              ) : null}
            </dl>
          ) : null}

          {/* 6 · Size selector with fit guide · 7 · Custom size */}
          <fieldset id="size-picker" className="mt-7 scroll-mt-32">
            <div className="mb-3 flex items-center justify-between">
              <legend className="field-label">Size</legend>
              <button type="button" onClick={() => setGuide(true)} className="text-sm text-burgundy underline underline-offset-4 hover:text-rose">
                Size guide
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {SIZES.map((s) => (
                <label key={s} className={`grid h-12 min-w-12 cursor-pointer place-items-center border px-3 text-[0.95rem] transition-colors ${size === s ? "border-burgundy bg-burgundy text-ivory" : "border-hairline hover:border-burgundy"}`}>
                  <input type="radio" name="size" value={s} checked={size === s} onChange={() => { setSize(s); setNeedSize(false); }} className="sr-only" />
                  {s}
                </label>
              ))}
              <label className={`grid h-12 cursor-pointer place-items-center border px-4 text-[0.95rem] transition-colors ${size === "Custom" ? "border-burgundy bg-burgundy text-ivory" : "border-hairline hover:border-burgundy"}`}>
                <input type="radio" name="size" value="Custom" checked={size === "Custom"} onChange={() => { setSize("Custom"); setNeedSize(false); }} className="sr-only" />
                Custom size
              </label>
            </div>
            {size === "Custom" ? (
              <p className="mt-3 text-sm text-ink-muted">
                The atelier will take your measurements after you {ready ? "order" : "request the piece"}, in person or over video.
              </p>
            ) : null}
            {needSize ? (
              <p role="alert" className="mt-3 text-sm text-rose">
                Please choose a size, or Custom size.
              </p>
            ) : null}
          </fieldset>

          {/* Add-ons */}
          {piece.addOns.length ? (
            <fieldset className="mt-6">
              <legend className="field-label mb-2">Add to the look</legend>
              {piece.addOns.map((a) => (
                <label key={a.id} className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.95rem]">
                  <input
                    type="checkbox"
                    checked={addOns.includes(a.id)}
                    onChange={() => setAddOns((v) => (v.includes(a.id) ? v.filter((x) => x !== a.id) : [...v, a.id]))}
                    className="h-4 w-4 accent-[var(--burgundy)]"
                  />
                  {a.name} <span className="text-ink-muted">+ {price(a.price)}</span>
                </label>
              ))}
            </fieldset>
          ) : null}

          {/* 8 · Delivery estimate */}
          <div className="mt-7">
            <DeliveryEstimate status={piece.status} />
          </div>

          {/* 9 · Primary action · 10 · WhatsApp and consultation */}
          <div className="mt-7 space-y-3">
            <button type="button" onClick={onPrimary} className="btn w-full">
              {primaryLabel}
            </button>
            {added ? (
              <p role="status" className="text-center text-sm text-ink">
                {ready ? "Added to your bag." : "Added to your requests."}{" "}
                <Link href="/bag" className="font-semibold text-burgundy underline underline-offset-4">
                  View bag
                </Link>
              </p>
            ) : null}
            <div className="grid grid-cols-2 gap-3">
              {whatsapp ? (
                <a href={whatsapp} target="_blank" rel="noreferrer" className="btn btn-outline px-3">
                  <WhatsAppIcon className="h-4 w-4" /> WhatsApp
                </a>
              ) : (
                <Link href={`/appointments?occasion=${encodeURIComponent(piece.occasions[0] ?? "")}`} className="btn btn-outline px-3">
                  Enquire
                </Link>
              )}
              <Link href="/appointments" className="btn btn-outline px-3">
                Book consult
              </Link>
            </div>
          </div>

          {/* 11 · Accordions */}
          <div className="mt-10 border-t border-hairline">
            <details className="acc border-b border-hairline" open>
              <summary className="text-[0.8rem] font-semibold uppercase tracking-[0.14em]">Fabric</summary>
              <div className="pb-5 text-[0.95rem] text-ink-muted">
                <p>{piece.fabrics.length ? piece.fabrics.join(", ") : "Fabric details on request."}</p>
                <p className="mt-2">Product code {piece.code}.</p>
              </div>
            </details>
            <details className="acc border-b border-hairline">
              <summary className="text-[0.8rem] font-semibold uppercase tracking-[0.14em]">Embroidery</summary>
              <div className="pb-5 text-[0.95rem] text-ink-muted">
                {crafts.length ? (
                  <ul className="space-y-2">
                    {crafts.map((c) => (
                      <li key={c!.slug}>
                        <Link href={`/crafts/${c!.slug}`} className="font-semibold text-burgundy hover:text-rose">
                          {c!.name}
                        </Link>{" "}
                        — {c!.line}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Hand embroidered in the Kesari atelier, Ahmedabad. Ask us for close-up photographs of the work.</p>
                )}
              </div>
            </details>
            <details className="acc border-b border-hairline">
              <summary className="text-[0.8rem] font-semibold uppercase tracking-[0.14em]">Care</summary>
              <p className="pb-5 text-[0.95rem] text-ink-muted">
                Professional dry cleaning is recommended for embroidered and embellished garments. Store in a clean, dry
                place away from direct sunlight, moisture and excessive heat, and follow the specific care instructions.{" "}
                <Link href="/client-care#care" className="text-burgundy underline underline-offset-4">
                  Garment Care Guide
                </Link>
              </p>
            </details>
            <details className="acc border-b border-hairline">
              <summary className="text-[0.8rem] font-semibold uppercase tracking-[0.14em]">Shipping &amp; returns</summary>
              <div className="pb-5 text-[0.95rem] text-ink-muted">
                <p>Complimentary shipping within India. International shipping is available to selected destinations, with applicable duties and taxes payable by the customer unless stated otherwise.</p>
                <p className="mt-2">
                  {ready && size !== "Custom"
                    ? "Eligible ready-to-ship pieces may be considered for exchange or store credit, subject to inspection and approval."
                    : "Made-to-order and customised pieces are generally final sale, except for verified defects or where applicable law requires otherwise."}{" "}
                  Please report exchange requests or product issues within 48 hours of delivery.{" "}
                  <Link href="/client-care#returns" className="text-burgundy underline underline-offset-4">
                    Return &amp; Exchange Policy
                  </Link>
                </p>
              </div>
            </details>
          </div>
        </div>
      </div>

      {/* Mobile sticky purchase bar */}
      <div className="pdp-sticky fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-ivory/95 px-[var(--gutter)] pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-sm lg:hidden">
        <div className="flex gap-2">
          {whatsapp ? (
            <a href={whatsapp} target="_blank" rel="noreferrer" aria-label="Ask on WhatsApp" className="btn btn-outline w-14 shrink-0 px-0">
              <WhatsAppIcon />
            </a>
          ) : null}
          <button type="button" onClick={onPrimary} className="btn flex-1 px-3">
            {primaryLabel} · {price(total)}
          </button>
        </div>
      </div>

      {guide ? <SizeGuide menswear={menswear} onClose={() => setGuide(false)} /> : null}
    </>
  );
}
