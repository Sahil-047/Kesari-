import { str, type PageContent } from "@/lib/cms/sections";
import { instagramUrl, isEmail, isPhone, isWhatsapp } from "@/lib/contact";

const keep = (value: string, ok: (v: string) => boolean) => (value && ok(value) ? value.trim() : "");

export type SiteSettings = {
  announcements: { text: string; href?: string }[];
  contact: { whatsapp: string; phone: string; email: string; instagram: string };
};

/** Global settings from the CMS "site" page (announcement bar, contact details). */
export function siteSettings(page: PageContent): SiteSettings {
  const of = (type: string) => page.sections.find((s) => s.type === type && s.enabled);
  const bar = of("announcement");
  const contact = of("contact")?.settings ?? {};
  return {
    announcements: (bar?.blocks ?? [])
      .map((b) => ({ text: str(b.settings, "text"), href: str(b.settings, "href") || undefined }))
      .filter((m) => m.text),
    // A detail that isn't a real number, address or Instagram link is left out, never shown as a broken link.
    contact: {
      whatsapp: keep(str(contact, "whatsapp"), isWhatsapp),
      phone: keep(str(contact, "phone"), isPhone),
      email: keep(str(contact, "email"), isEmail),
      instagram: instagramUrl(str(contact, "instagram")) ?? "",
    },
  };
}

/** wa.me link to the house, or null when no number is set. */
export function whatsappLink(number: string, text: string): string | null {
  let digits = number.replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
