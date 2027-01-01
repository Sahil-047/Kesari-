"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { MAX_QUANTITY, useStore, type BagLine } from "@/context/StoreContext";
import { api } from "@/lib/api/client";
import { failed, failure, findProblems, pointOut, problemsFrom, rules, type Problems } from "@/lib/store/forms";
import { toast } from "@/lib/store/toast";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { chosenPrice, STATUS_LABEL, type Piece } from "@/lib/store/catalogue";
import { whatsappLink } from "@/lib/store/site";
import Field from "./Field";
import Photo from "./Photo";
import Price from "./Price";
import ShopGrid from "./ShopGrid";
import { PlusIcon, WhatsAppIcon } from "./icons";
import { BODY, QUIET, SOLID, TITLE } from "./sections/look";

type Placed = { orderNumber: string };

const FIELD =
  "min-h-12 w-full bg-ivory px-4 text-body text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-burgundy";
const LABEL = "mb-1.5 block text-ui text-ink-muted";
const STEP = "grid h-11 w-11 place-items-center text-burgundy transition-colors duration-300 enabled:hover:bg-burgundy enabled:hover:text-ivory disabled:opacity-35";

/** Bag: the pieces chosen on the left, a short request form on the right (website or WhatsApp). */
export default function BagView() {
  const { ready, region, bag, removeFromBag, restoreToBag, setQuantity, emptyBag } = useStore();
  const { contact } = useSite();
  const cat = useCatalogue();
  const lines = bag.map((l, index) => ({ line: l, index, piece: cat.piece(l.slug) })).filter((x) => x.piece);
  // Today's price, as the order will have it: a sale may have started or ended since the piece was added.
  const unit = (line: BagLine, piece: Piece): { price: number; was?: number } => chosenPrice(piece, line.choice, line.addOns) ?? { price: line.price ?? piece.price };
  const total = lines.reduce((n, { line, piece }) => n + unit(line, piece!).price * line.quantity, 0);
  const onRequest = lines.some(({ line, piece }) => !unit(line, piece!).price);

  const [sending, setSending] = useState(false);
  const [problems, setProblems] = useState<Problems>({});
  const [placed, setPlaced] = useState<Placed | null>(null);

  const summary = lines
    .map(({ line, piece }) => `• ${piece!.name}${line.size ? ` (${line.size})` : ""}${line.option ? ` ${line.option}` : ""} × ${line.quantity}`)
    .join("\n");
  const whatsapp = whatsappLink(contact.whatsapp, `Hello Kesari, I would like to order:\n${summary}`);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const found = findProblems(data, { name: rules.name, phone: rules.phone, email: rules.emailOptional });
    setProblems(found);
    toast.clearErrors();
    if (Object.keys(found).length) return pointOut(form, found);
    setSending(true);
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
      // Sent: the same pieces must not be requested twice by accident.
      emptyBag();
      window.scrollTo({ top: 0, behavior: "instant" });
      toast.success(`Request ${result.orderNumber} sent.`);
    } catch (err) {
      const refused = problemsFrom(err, ["name", "phone", "email", "city", "note"]);
      setProblems(refused);
      if (Object.keys(refused).length) pointOut(form, refused);
      else {
        // The API names a piece by its slug; the visitor knows it by its name.
        const text = lines.reduce((t, { piece }) => t.replace(`"${piece!.slug}"`, piece!.name), failure(err));
        failed(text, whatsapp ? { label: "WhatsApp", href: whatsapp } : undefined);
      }
    } finally {
      setSending(false);
    }
  };

  const remove = (index: number, line: BagLine, name: string) => {
    removeFromBag(index);
    toast.success(`${name} removed.`, { action: { label: "Undo", onClick: () => restoreToBag(index, line) } });
  };
  /** A field being corrected stops being marked. */
  const clear = (e: FormEvent<HTMLFormElement>) => {
    const { name } = e.target as HTMLInputElement;
    if (problems[name]) setProblems(Object.fromEntries(Object.entries(problems).filter(([k]) => k !== name)));
  };

  if (placed) {
    return (
      <div role="status" className="mx-auto max-w-3xl px-4 py-16 text-center lg:py-24">
        <h1 className={`text-balance ${TITLE}`}>Thank you. We have your request.</h1>
        <p className={`mt-5 ${BODY}`}>
          Your reference is <span className="text-burgundy">{placed.orderNumber}</span>. The atelier will call to confirm measurements, payment and delivery.
        </p>
        <Link href="/shop" className={`mt-8 ${SOLID}`}>
          Back to the shop
        </Link>
      </div>
    );
  }

  // The saved bag is read a moment after the page opens: never say "empty" before that.
  if (!ready) return <div className="min-h-[80svh]" />;

  if (!lines.length) {
    return (
      <div className="pb-20 lg:pb-28">
        <div className="px-4 pb-10 pt-12 text-center lg:pb-14 lg:pt-16">
          <h1 className={TITLE}>Your bag is empty</h1>
          <Link href="/shop" className={`mt-7 ${SOLID}`}>
            Shop all pieces
          </Link>
        </div>
        <ShopGrid pieces={cat.pieces.slice(0, 4)} />
      </div>
    );
  }

  return (
    <div className="pb-20 lg:px-1.5 lg:pb-28">
      <h1 className={`px-4 pb-7 pt-9 lg:px-8 lg:pb-9 lg:pt-12 ${TITLE}`}>Your bag</h1>
      {/* Both sides start on one line; a single piece also ends level with the total. */}
      <div className="grid gap-1.5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <ul className="grid gap-1.5 max-xl:content-start">
          {lines.map(({ line, index, piece }) => (
            <li key={`${line.slug}-${line.size}-${line.option}`} className="grid grid-cols-[8.5rem_minmax(0,1fr)] bg-champagne/45 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:grid-cols-2">
              <Link href={`/product/${piece!.slug}`} className="group relative min-h-full overflow-hidden bg-champagne before:block before:pt-[133.333%]">
                <Photo
                  src={piece!.images[0]}
                  alt={piece!.name}
                  sizes="(min-width: 1024px) 48vw, 80vw"
                  label={piece!.name}
                  className="transition-transform duration-700 ease-out can-hover:group-hover:scale-[1.02]"
                />
              </Link>
              <div className="flex flex-col p-4 sm:p-7 lg:p-8">
                <Link
                  href={`/product/${piece!.slug}`}
                  className="piece-name text-balance text-h4 font-medium leading-tight tracking-[-0.02em] text-burgundy transition-colors duration-300 hover:text-rose "
                >
                  {piece!.name}
                </Link>
                <Price now={unit(line, piece!).price * line.quantity} was={(unit(line, piece!).was ?? 0) * line.quantity} className="mt-2 text-lead text-ink" />
                <div className="mt-3 grid gap-0.5 text-body text-ink-muted sm:mt-5 ">
                  {line.size ? <p>{line.size === "Custom" ? "Custom size" : `Size ${line.size}`}</p> : null}
                  {line.option ? <p>{line.option}</p> : null}
                  {piece!.status ? <p>{STATUS_LABEL[piece!.status]}</p> : null}
                </div>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 pt-4">
                  <div role="group" aria-label={`Quantity of ${piece!.name}`} className="flex items-center bg-ivory">
                    <button type="button" disabled={line.quantity <= 1} onClick={() => setQuantity(index, line.quantity - 1)} aria-label="One less" className={STEP}>
                      <span aria-hidden className="h-px w-3 bg-current" />
                    </button>
                    <span aria-live="polite" className="min-w-6 text-center text-body tabular-nums">
                      {line.quantity}
                    </span>
                    <button type="button" disabled={line.quantity >= MAX_QUANTITY} onClick={() => setQuantity(index, line.quantity + 1)} aria-label="One more" className={STEP}>
                      <PlusIcon />
                    </button>
                  </div>
                  <button type="button" onClick={() => remove(index, line, piece!.name)} aria-label={`Remove ${piece!.name}`} className={QUIET}>
                    Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* Starts level with the first piece, then stays in view. On a short screen it rests higher, so its buttons still fit. */}
        <div className="self-start bg-champagne/45 lg:sticky lg:top-[min(calc(var(--header-h)+0.375rem),calc(100svh-47rem))] px-4 py-8 sm:px-7 lg:px-9 lg:py-9">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 className="text-body text-ink">Estimated total</h2>
            <div className="text-right">
              <Price now={total} className="text-h3 font-medium tracking-[-0.02em] text-burgundy" />
            </div>
          </div>
          {total && onRequest ? <p className="mt-1.5 text-ui text-ink">Plus the pieces priced on request.</p> : null}
          <p className="mt-1.5 text-ui leading-relaxed text-ink-muted">
            {region.currency !== "INR" ? "You will be billed in Indian rupees. " : ""}Domestic shipping is complimentary. Applicable international shipping charges are communicated before order confirmation, with applicable customs duties and taxes payable by the customer unless expressly stated otherwise.
          </p>

          <form noValidate onSubmit={onSubmit} onInput={clear} className="mt-6 grid gap-4">
            <Field label="Full name" name="name" required maxLength={120} autoComplete="name" problem={problems.name} labelClass={LABEL} className={FIELD} />
            <Field label="Phone" name="phone" type="tel" required autoComplete="tel" inputMode="tel" problem={problems.phone} labelClass={LABEL} className={FIELD} />
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-1.5">
              <Field label="Email (optional)" name="email" type="email" autoComplete="email" inputMode="email" problem={problems.email} labelClass={LABEL} className={FIELD} />
              <label>
                <span className={LABEL}>City (optional)</span>
                <input name="city" maxLength={80} autoComplete="address-level2" className={FIELD} />
              </label>
            </div>
            <label>
              <span className={LABEL}>Note (optional)</span>
              <textarea name="note" rows={2} maxLength={1000} className={`block resize-none py-3 ${FIELD}`} />
            </label>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
            <div className="mt-2 grid gap-1.5">
              <button type="submit" disabled={sending} className={`w-full disabled:opacity-60 ${SOLID}`}>
                {sending ? "Sending…" : "Place request"}
              </button>
              {whatsapp ? (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="action inline-flex min-h-12 items-center justify-center gap-2 bg-ivory px-4 text-ui font-semibold text-burgundy transition-colors duration-300 hover:bg-burgundy hover:text-ivory"
                >
                  <WhatsAppIcon className="h-4 w-4" /> Send on WhatsApp
                </a>
              ) : null}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
