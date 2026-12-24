/**
 * What counts as a usable contact detail. The Studio refuses anything else
 * before saving, and the site leaves out any that slipped through, so a typo
 * never becomes a broken link.
 */

const digitsOf = (v: string) => v.replace(/\D/g, "");
const phoneLike = (v: string) => /^\+?[\d\s()-]+$/.test(v.trim());

/** https link to an Instagram page, from a link or an @handle; null when it is neither. */
export function instagramUrl(value: string): string | null {
  const v = value.trim();
  const handle = /^@([A-Za-z0-9._]{1,30})$/.exec(v);
  if (handle) return `https://instagram.com/${handle[1]}`;
  try {
    const url = new URL(/^(www\.)?instagram\.com\//i.test(v) ? `https://${v}` : v);
    return url.protocol === "https:" && /(^|\.)instagram\.com$/i.test(url.hostname) ? url.toString() : null;
  } catch {
    return null;
  }
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isPhone = (v: string) => phoneLike(v) && digitsOf(v).length >= 7 && digitsOf(v).length <= 15;
export const isWhatsapp = (v: string) => phoneLike(v) && digitsOf(v).length >= 10 && digitsOf(v).length <= 15;

/** The problem with a typed value, in words for the editor; null when it is fine. */
export const contactChecks = {
  whatsapp: (v: string) => (isWhatsapp(v) ? null : "Enter the WhatsApp number with country code, e.g. 919876543210."),
  phone: (v: string) => (isPhone(v) ? null : "Enter a phone number, e.g. +91 98765 43210."),
  email: (v: string) => (isEmail(v) ? null : "Enter an email address, e.g. name@example.com."),
  instagram: (v: string) =>
    instagramUrl(v) ? null : "Paste the link to the Instagram page (https://instagram.com/…) or the @handle.",
};
