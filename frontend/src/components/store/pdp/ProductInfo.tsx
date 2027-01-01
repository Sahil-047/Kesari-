"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { MailIcon, NeedleIcon, PhoneIcon, TapeIcon, VanIcon, VideoIcon, WhatsAppIcon } from "@/components/store/icons";
import { QUIET } from "@/components/store/sections/look";
import { useCatalogue, useSite } from "@/context/CatalogueContext";
import { useStore } from "@/context/StoreContext";
import { panelColours, type PRODUCT_FOLDS } from "@/lib/cms/design";
import { sortDetails } from "@/lib/productDetails";
import type { Piece } from "@/lib/store/catalogue";
import { outside, safeHref, telLink } from "@/lib/store/navigation";

const SERVICE_ICONS: Record<string, typeof NeedleIcon> = { customise: NeedleIcon, delivery: VanIcon, preview: VideoIcon, fitting: TapeIcon };
const PILL =
  "inline-flex min-h-11 min-w-0 max-w-full grow items-center only:grow-0 justify-center gap-2 rounded-full border border-current/25 px-3 py-2 text-center text-ui leading-snug text-ink transition-colors duration-300 hover:border-burgundy hover:text-burgundy";
const SUBTITLE = "pb-2 text-ui font-semibold text-burgundy";

function Fold({ id, title, children }: { id: (typeof PRODUCT_FOLDS)[number][0]; title: string; children: ReactNode }) {
  return (
    <details data-fold={id} className="acc acc-line group/fold scroll-mt-[calc(var(--header-offset)+0.5rem)] border-b border-hairline">
      <summary className="gap-4 py-4 text-body uppercase leading-snug tracking-[0.08em] text-ink transition-colors after:hidden! hover:text-burgundy group-open/fold:text-burgundy lg:py-5">
        {title}
        <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
          <path d="M1 8h14" />
          <path d="M8 1v14" className="origin-center transition-transform group-open/fold:scale-y-0 motion-reduce:transition-none" />
        </svg>
      </summary>
      <div className="pdp-body grid min-w-0 gap-4 pb-6 text-body leading-relaxed text-ink-muted">{children}</div>
    </details>
  );
}

/** One line of the details: its name at the left, what it is beside it. */
function DetailLine({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-baseline gap-x-5 border-b border-hairline py-2.5 last:border-0">
      <dt className="break-words text-ui leading-snug text-ink-muted">{label}</dt>
      <dd className="grid gap-1 break-words font-medium leading-snug text-ink">{children}</dd>
    </div>
  );
}

/** Words from the Studio, with their line breaks; nothing while blank. */
const Words = ({ children }: { children?: string }) => (children ? <p className="whitespace-pre-line">{children}</p> : null);

function InfoLink({ label, href }: { label?: string; href?: string }) {
  const to = safeHref(href ?? "");
  return label && to ? (
    <Link href={to} {...outside(to)} className={`${QUIET} underline decoration-current/40 underline-offset-4`}>
      {label}
    </Link>
  ) : null;
}

/** Everything about the piece itself: the Studio's free text in named lines, notes and care, then its craftsmanship and embroidery. */
function Details({ piece, empty }: { piece: Piece; empty: string }) {
  const cat = useCatalogue();
  const { groups, notes, care } = sortDetails(piece.details ?? []);
  const crafts = piece.crafts.flatMap((c) => cat.craft(c) ?? []);
  const craftsmanship = piece.craftsmanship?.trim();
  return (
    <>
      {!groups.length && !notes.length && !care.length ? <Words>{empty}</Words> : null}
      {groups.map((group, i) => (
        <div key={i}>
          {group.title ? <h2 className={SUBTITLE}>{group.title}</h2> : null}
          <dl>
            {group.rows.map((row) => (
              <DetailLine key={`${row.label}:${row.value}`} label={row.label}>{row.value}</DetailLine>
            ))}
          </dl>
        </div>
      ))}
      {notes.length ? (
        <ul className="grid list-disc gap-1.5 pl-4 leading-snug text-ink marker:text-gold">
          {notes.map((note) => <li key={note} className="break-words pl-1">{note}</li>)}
        </ul>
      ) : null}
      {care.length ? (
        <dl>
          <DetailLine label="Care">{care.map((line) => <span key={line}>{line}</span>)}</DetailLine>
        </dl>
      ) : null}
      {craftsmanship ? (
        <div>
          <h2 className={SUBTITLE}>Craftsmanship</h2>
          <p className="whitespace-break-spaces text-ink [overflow-wrap:anywhere]">{piece.craftsmanship}</p>
        </div>
      ) : null}
      {crafts.length ? (
        <div>
          <h2 className={SUBTITLE}>Embroidery</h2>
          {crafts.map((c) => (
            <p key={c.slug}>
              <span className="text-burgundy">{c.name}</span>
              {c.line ? `: ${c.line}` : ""}
            </p>
          ))}
        </div>
      ) : null}
    </>
  );
}

/** The sections below the purchase options, always in this order. Their words and colours are the Studio's "Product page" settings. */
export default function ProductInfo({ piece, custom, enquiry }: { piece: Piece; custom: boolean; enquiry: string | null }) {
  const { region } = useStore();
  const { contact, productPage } = useSite();
  const { words: w, services } = productPage;
  const chosen = panelColours(productPage.background, productPage.colour, "#fbf7ee");
  const colours: Record<string, string> | undefined = chosen && { ...chosen, "--hairline": "color-mix(in srgb, var(--ink) 18%, transparent)" };
  const returns =
    region.code !== "IN" ? w.returnsAbroad : custom ? w.returnsMade : piece.status === null ? w.returnsUnknown : piece.status === "ready" ? w.returnsReady : w.returnsMade;

  return (
    <div
      className={`pdp-info mt-6 border-t border-hairline ${colours ? "px-4 lg:px-5" : ""}`}
      style={colours}
    >
      <Fold id="details" title={w.detailsTitle || "Product Details"}>
        <Details piece={piece} empty={w.detailsEmpty} />
      </Fold>

      <Fold id="stylist" title={w.stylistTitle || "Contact Our Stylist"}>
        <Words>{w.stylistText}</Words>
        {services.length ? (
          <ul className="pdp-services grid grid-cols-2 gap-x-4 gap-y-4 py-1 leading-snug text-ink">
            {services.map(({ label, icon }, i) => {
              const Icon = SERVICE_ICONS[icon] ?? NeedleIcon;
              return (
                <li key={i} className="flex min-w-0 items-center gap-2.5 text-ui leading-snug">
                  <Icon className="h-5 w-5 shrink-0 text-burgundy" /> <span>{label}</span>
                </li>
              );
            })}
          </ul>
        ) : null}
        <div className="pdp-contacts flex flex-wrap gap-2">
          {contact.phone ? (
            <a href={telLink(contact.phone)} className={PILL}>
              <PhoneIcon className="h-4 w-4 shrink-0" /> {contact.phone}
            </a>
          ) : null}
          {enquiry ? (
            <a href={enquiry} target="_blank" rel="noreferrer" className={PILL}>
              <WhatsAppIcon className="h-4 w-4 shrink-0" /> {w.stylistChat || "Chat With Us"}
            </a>
          ) : null}
          {contact.email ? (
            <a href={`mailto:${contact.email}`} className={PILL}>
              <MailIcon className="h-4 w-4 shrink-0" /> <span className="min-w-0 [overflow-wrap:anywhere]">{contact.email}</span>
            </a>
          ) : null}
          {!contact.phone && !enquiry && !contact.email ? <Link href="/client-care" className={PILL}>Client Care</Link> : null}
        </div>
        {contact.hours ? <p className="pdp-hours whitespace-pre-line text-ui font-medium leading-snug text-ink-muted">{contact.hours}</p> : null}
      </Fold>

      <Fold id="care" title={w.careTitle || "Care Guide"}>
        <Words>{w.careText}</Words>
        <InfoLink label={w.careLabel} href={w.careHref} />
      </Fold>

      <Fold id="shipping" title={w.shippingTitle || "Shipping & Return"}>
        <Words>{w.shippingText}</Words>
        <Words>{[returns, w.returnsReport].filter(Boolean).join(" ")}</Words>
        <div className="flex flex-wrap gap-x-5">
          <InfoLink label={w.shippingLabel} href={w.shippingHref} />
          <InfoLink label={w.returnsLabel} href={w.returnsHref} />
          <InfoLink label={w.abroadLabel} href={w.abroadHref} />
        </div>
      </Fold>

      {w.disclaimerText ? (
        <Fold id="disclaimer" title={w.disclaimerTitle || "Disclaimer"}>
          <Words>{w.disclaimerText}</Words>
        </Fold>
      ) : null}
    </div>
  );
}
