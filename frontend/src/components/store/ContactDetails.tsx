import Link from "next/link";
import { unbroken, whatsappLabel } from "@/lib/contact";
import { mapLink, outside, telLink } from "@/lib/store/navigation";
import { whatsappLink, type SiteSettings } from "@/lib/store/site";
import { WhatsAppIcon } from "./icons";

const LINK = "inline-flex min-h-11 items-center gap-2 text-burgundy underline underline-offset-4 hover:text-rose";

/** How to reach the house: WhatsApp first, then phone, email, address and hours. Until there is a way to write or call, the consultation page. */
export default function ContactDetails({ contact, message }: { contact: SiteSettings["contact"]; message: string }) {
  const whatsapp = whatsappLink(contact.whatsapp, message);
  return (
    <div className="mt-4 text-center text-body">
      <div className="flex flex-wrap items-center justify-center gap-x-7">
        {whatsapp ? (
          <a className={LINK} href={whatsapp} {...outside(whatsapp)}>
            <WhatsAppIcon />
            WhatsApp {whatsappLabel(contact.whatsapp)}
          </a>
        ) : null}
        {contact.phone ? <a className={LINK} href={telLink(contact.phone)}>{unbroken(contact.phone)}</a> : null}
        {contact.email ? <a className={`${LINK} [overflow-wrap:anywhere]`} href={`mailto:${contact.email}`}>{contact.email}</a> : null}
        {!whatsapp && !contact.phone && !contact.email ? <Link className={LINK} href="/appointments">Book a Private Consultation</Link> : null}
      </div>
      {contact.address ? (
        <a className="mt-3 inline-block whitespace-pre-line leading-snug hover:text-rose" href={mapLink(contact.address)} {...outside("https:")}>
          {contact.address}
        </a>
      ) : null}
      {contact.hours ? <p className="mt-3 whitespace-pre-line leading-snug text-ink-muted">{contact.hours}</p> : null}
    </div>
  );
}
