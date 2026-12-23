import Link from "next/link";
import { getPage } from "@/lib/store/data";
import { siteSettings, whatsappLink } from "@/lib/store/site";

export default async function ClientCareContact() {
  const { contact } = siteSettings(await getPage("site"));
  const whatsapp = whatsappLink(contact.whatsapp, "Hello Kesari, I would like assistance with my order.");
  const link = "inline-flex min-h-11 items-center text-burgundy underline underline-offset-4 hover:text-rose";

  return (
    <section className="mt-12 bg-champagne/40 px-5 py-9 text-center lg:px-10">
      <h2 className="display text-[2rem]">Contact Client Care</h2>
      <p className="lede mt-2">For help with an existing order, please include your order number.</p>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6">
        {contact.email && <a className={`${link} break-all`} href={`mailto:${contact.email}`}>{contact.email}</a>}
        {contact.phone && <a className={link} href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}>{contact.phone}</a>}
        {whatsapp && <a className={link} href={whatsapp} target="_blank" rel="noreferrer">WhatsApp</a>}
        {!contact.email && !contact.phone && !whatsapp && (
          <Link className={link} href="/appointments">Book a Private Consultation</Link>
        )}
      </div>
    </section>
  );
}
