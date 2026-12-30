/**
 * What counts as a usable contact detail. The Studio refuses anything else
 * before saving, and the site leaves out any that slipped through, so a typo
 * never becomes a broken link.
 */

const digitsOf = (v: string) => v.replace(/\D/g, "");
const phoneLike = (v: string) => /^\+?[\d\s()-]+$/.test(v.trim());

/** The house's social pages: the websites each link may lead to, and where an @name goes. */
export const SOCIALS = [
  { key: "instagram", label: "Instagram", hosts: ["instagram.com"], at: "https://instagram.com/" },
  { key: "facebook", label: "Facebook", hosts: ["facebook.com", "fb.com", "fb.me"], at: "https://facebook.com/" },
  { key: "youtube", label: "YouTube", hosts: ["youtube.com", "youtu.be"], at: "https://youtube.com/@" },
  { key: "pinterest", label: "Pinterest", hosts: ["pinterest.com", "pin.it"], at: "https://pinterest.com/" },
  { key: "linkedin", label: "LinkedIn", hosts: ["linkedin.com"], at: "" },
  { key: "x", label: "X", hosts: ["x.com", "twitter.com"], at: "https://x.com/" },
] as const;
export type SocialKey = (typeof SOCIALS)[number]["key"];

/** https link to the house's page there, from a link or an @name; null when it is neither, or only the website's own front page. */
export function socialUrl(key: SocialKey, value: string): string | null {
  const { hosts, at } = SOCIALS.find((s) => s.key === key)!;
  const v = value.trim();
  const name = /^@([\w.-]{1,50})$/.exec(v);
  if (name) return at ? at + name[1] : null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`);
    const known = hosts.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
    if (!known || !/^https?:$/.test(url.protocol) || url.pathname === "/") return null;
    url.protocol = "https:";
    return url.toString();
  } catch {
    return null;
  }
}

/** The digits WhatsApp needs: country code first, without a leading 0; a number of 10 digits is Indian. */
export function whatsappDigits(v: string): string {
  const digits = digitsOf(v).replace(/^0+/, "");
  return digits.length === 10 ? `91${digits}` : digits;
}

/** Keeps a number on one line. */
export const unbroken = (v: string) => v.trim().replace(/\s+/g, "\u00a0").replace(/-/g, "\u2011");
/** The WhatsApp number as people read it: +91 98765 43210. */
export function whatsappLabel(v: string): string {
  const digits = whatsappDigits(v);
  if (/^91\d{10}$/.test(digits)) return unbroken(`+91 ${digits.slice(2, 7)} ${digits.slice(7)}`);
  return unbroken(/^\+\d+[\s-]/.test(v.trim()) ? v : `+${digits}`);
}

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const isPhone = (v: string) => phoneLike(v) && digitsOf(v).length >= 7 && digitsOf(v).length <= 15;
export const isWhatsapp = (v: string) => phoneLike(v) && whatsappDigits(v).length >= 11 && whatsappDigits(v).length <= 15;

/** The problem with a typed value, in words for the editor; null when it is fine. */
export const contactChecks = {
  whatsapp: (v: string) => (isWhatsapp(v) ? null : "Enter the WhatsApp number with country code, e.g. 919876543210."),
  phone: (v: string) => (isPhone(v) ? null : "Enter a phone number, e.g. +91 98765 43210."),
  email: (v: string) => (isEmail(v) ? null : "Enter an email address, e.g. name@example.com."),
};
export const socialCheck = (key: SocialKey) => (v: string) => {
  const { label, hosts } = SOCIALS.find((s) => s.key === key)!;
  return socialUrl(key, v) ? null : `Paste the link to your ${label} page, e.g. https://${hosts[0]}/…`;
};
