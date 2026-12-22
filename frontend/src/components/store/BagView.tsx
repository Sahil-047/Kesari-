"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useStore } from "@/context/StoreContext";
import { api, ApiRequestError } from "@/lib/api/client";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { STATUS_LABEL } from "@/lib/store/catalogue";
import { whatsappLink } from "@/lib/store/site";
import Photo from "./Photo";

type Placed = { orderNumber: string };

/** Bag: lines with size/option, then a short request form (website or WhatsApp). */
export default function BagView() {
  const { bag, removeFromBag, price } = useStore();
  const { contact } = useSite();
  const cat = useCatalogue();
  const lines = bag.map((l) => ({ line: l, piece: cat.piece(l.slug) })).filter((x) => x.piece);
  const unit = (line: { price?: number }, piece: { price: number }) => line.price ?? piece.price;
  const total = lines.reduce((n, { line, piece }) => n + unit(line, piece!) * line.quantity, 0);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<Placed | null>(null);

  const summary = lines
    .map(({ line, piece }) => `• ${piece!.name}${line.size ? ` (${line.size})` : ""}${line.option ? ` ${line.option}` : ""} × ${line.quantity}`)
    .join("\n");
  const whatsapp = whatsappLink(contact.whatsapp, `Hello Kesari, I would like to order:\n${summary}`);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSending(true);
    setError(null);
    try {
      const result = await api.post<Placed>(
        "/orders",
        {
          channel: "website",
          items: lines.map(({ line }) => ({
            slug: line.slug,
            quantity: line.quantity,
            size: line.size,
            option: line.choice,
            addOns: line.addOns ?? [],
          })),
          customer: {
            name: data.get("name"),
            phone: data.get("phone"),
            email: data.get("email") || undefined,
            city: data.get("city") || undefined,
          },
          note: [summary, data.get("note")].filter(Boolean).join("\n\n"),
          website: data.get("website") || undefined,
        },
        false,
      );
      setPlaced(result);
    } catch (err) {
      setError(
        err instanceof ApiRequestError && err.details?.[0]
          ? err.details[0].message
          : "The request could not be sent. Please try again, or send it on WhatsApp.",
      );
    } finally {
      setSending(false);
    }
  };

  if (placed) {
    return (
      <div role="status" className="py-16 text-center">
        <p className="eyebrow">Request received</p>
        <p className="display mt-3 text-[2.4rem]">Thank you. Your reference is {placed.orderNumber}.</p>
        <p className="lede mt-3">The atelier will call to confirm measurements, payment and delivery.</p>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="py-16 text-center">
        <p className="display text-[2.2rem]">Your bag is empty.</p>
        <Link href="/shop" className="btn mt-6">
          Shop the collection
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-12 lg:grid-cols-12">
      <ul className="divide-y divide-hairline border-y border-hairline lg:col-span-7">
        {lines.map(({ line, piece }, i) => (
          <li key={`${line.slug}-${line.size}-${line.option}`} className="grid grid-cols-[6rem_1fr] gap-5 py-6 sm:grid-cols-[8rem_1fr]">
            <Link href={`/product/${piece!.slug}`} className="relative aspect-[3/4]">
              <Photo src={piece!.images[0]} alt={piece!.name} sizes="128px" label={piece!.name} />
            </Link>
            <div className="flex flex-col">
              <div className="flex justify-between gap-4">
                <Link href={`/product/${piece!.slug}`} className="font-serif text-[1.4rem] leading-tight text-burgundy hover:text-rose">
                  {piece!.name}
                </Link>
                <p className="shrink-0">{price(unit(line, piece!) * line.quantity)}</p>
              </div>
              <p className="mt-1 text-sm text-ink-muted">
                {[line.size && `Size ${line.size}`, line.option, line.quantity > 1 && `Qty ${line.quantity}`].filter(Boolean).join(" · ")}
              </p>
              <span className="chip mt-3 self-start" data-status={piece!.status}>
                {STATUS_LABEL[piece!.status]}
              </span>
              <button type="button" onClick={() => removeFromBag(i)} className="mt-auto self-start pt-3 text-sm text-ink-muted underline underline-offset-4 hover:text-rose">
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="lg:col-span-5">
        <div className="bg-champagne/60 p-6 sm:p-8">
          <div className="flex items-baseline justify-between border-b border-hairline pb-4">
            <p className="field-label">Estimated total</p>
            <p className="font-serif text-[1.6rem] text-burgundy">{price(total)}</p>
          </div>
          <p className="mt-3 text-sm text-ink-muted">
            Prices are billed in INR. Domestic shipping is complimentary. International shipping charges are confirmed before payment, with applicable customs duties and taxes payable by the customer unless expressly stated otherwise.
          </p>

          <form onSubmit={onSubmit} className="mt-6 grid gap-5">
            <label>
              <span className="field-label">Full name</span>
              <input name="name" required autoComplete="name" className="field" />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label>
                <span className="field-label">Phone</span>
                <input name="phone" type="tel" required autoComplete="tel" inputMode="tel" className="field" />
              </label>
              <label>
                <span className="field-label">Email</span>
                <input name="email" type="email" autoComplete="email" inputMode="email" className="field" />
              </label>
            </div>
            <label>
              <span className="field-label">City</span>
              <input name="city" autoComplete="address-level2" className="field" />
            </label>
            <label>
              <span className="field-label">Note (optional)</span>
              <input name="note" className="field" />
            </label>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            {error ? (
              <p role="alert" className="text-sm text-rose">
                {error}
              </p>
            ) : null}
            <button type="submit" disabled={sending} className="btn w-full">
              {sending ? "Sending…" : "Place request"}
            </button>
            {whatsapp ? (
              <a href={whatsapp} target="_blank" rel="noreferrer" className="btn btn-outline w-full">
                Send on WhatsApp instead
              </a>
            ) : null}
          </form>
        </div>
      </div>
    </div>
  );
}
