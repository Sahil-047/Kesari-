import ContactDetails from "@/components/store/ContactDetails";
import { getPage } from "@/lib/store/data";
import { siteSettings } from "@/lib/store/site";

export default async function ClientCareContact() {
  const { contact } = siteSettings(await getPage("site"));

  return (
    <section className="mt-12 bg-champagne/40 px-5 py-9 text-center lg:px-10">
      <h2 className="display text-h3">Contact Client Care</h2>
      <p className="lede mt-2">For help with an existing order, please include your order number.</p>
      <ContactDetails contact={contact} message="Hello Kesari, I would like assistance with my order." />
    </section>
  );
}
