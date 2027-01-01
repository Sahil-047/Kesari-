import ContactDetails from "@/components/store/ContactDetails";
import type { SiteSettings } from "@/lib/store/site";

export default function ClientCareContactBox({
  contact,
  title = "Contact Client Care",
  note = "For help with an existing order, please include your order number.",
}: {
  contact: SiteSettings["contact"];
  title?: string;
  note?: string;
}) {
  return (
    <section className="mt-12 bg-champagne/40 px-5 py-9 text-center lg:px-10">
      <h2 className="display text-h3">{title}</h2>
      {note ? <p className="lede mt-2">{note}</p> : null}
      <ContactDetails contact={contact} message="Hello Kesari, I would like assistance with my order." />
    </section>
  );
}
