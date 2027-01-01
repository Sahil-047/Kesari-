import * as yup from "yup";
import { isPageSlug } from "../util/enum/page.enum.js";

const MAX_CONTENT_BYTES = 512 * 1024;


function hasUnsafeKey(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(hasUnsafeKey);
  if (value && typeof value === "object") {
    return Object.entries(value).some(
      ([key, child]) => key.startsWith("$") || key.includes(".") || hasUnsafeKey(child),
    );
  }
  return false;
}

/* Contact details and social links (the "contact" and "footer" sections of the site page): same rules as the Studio's lib/contact.ts. */
const digitsOf = (v: string) => v.replace(/\D/g, "");
const phoneLike = (v: string) => /^\+?[\d\s()-]+$/.test(v.trim());
/** A number of 10 digits is Indian: its country code is added. */
const whatsappDigits = (v: string) => digitsOf(v).replace(/^0+/, "").replace(/^\d{10}$/, "91$&");
const CONTACT_RULES: Record<string, [(v: string) => boolean, string]> = {
  whatsapp: [(v) => phoneLike(v) && whatsappDigits(v).length >= 11 && whatsappDigits(v).length <= 15, "Enter the WhatsApp number with country code"],
  phone: [(v) => phoneLike(v) && digitsOf(v).length >= 7 && digitsOf(v).length <= 15, "Enter a valid phone number"],
  email: [(v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()), "Enter a valid email address"],
};
/** The websites each social link may lead to, and whether an @name is enough. */
const SOCIALS: Record<string, { label: string; hosts: string[]; names: boolean }> = {
  instagram: { label: "Instagram", hosts: ["instagram.com"], names: true },
  facebook: { label: "Facebook", hosts: ["facebook.com", "fb.com", "fb.me"], names: true },
  youtube: { label: "YouTube", hosts: ["youtube.com", "youtu.be"], names: true },
  pinterest: { label: "Pinterest", hosts: ["pinterest.com", "pin.it"], names: true },
  linkedin: { label: "LinkedIn", hosts: ["linkedin.com"], names: false },
  x: { label: "X", hosts: ["x.com", "twitter.com"], names: true },
};

function isSocial({ hosts, names }: (typeof SOCIALS)[string], value: string) {
  const v = value.trim();
  if (/^@[\w.-]{1,50}$/.test(v)) return names;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`);
    return /^https?:$/.test(url.protocol) && url.pathname !== "/" && hosts.some((h) => url.hostname === h || url.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** The first social link of the footer that does not lead to its website. */
function socialProblem(sections: { type?: string; settings?: Record<string, unknown> }[] = []) {
  const settings = sections.find((s) => s.type === "footer")?.settings;
  for (const [key, social] of Object.entries(SOCIALS)) {
    const value = settings?.[key];
    if (typeof value === "string" && value.trim() && !isSocial(social, value)) return `Footer: Paste the link to your ${social.label} page.`;
  }
  return null;
}

/** The first contact detail that is not a usable number or address. */
function contactProblem(sections: { type?: string; settings?: Record<string, unknown> }[] = []) {
  for (const section of sections) {
    if (section.type !== "contact") continue;
    for (const [field, [ok, message]] of Object.entries(CONTACT_RULES)) {
      const value = section.settings?.[field];
      if (typeof value === "string" && value.trim() && !ok(value)) return `Contact details: ${message}.`;
    }
  }
  return null;
}

/* The strip, navbar and footer (site page): links and colours that go into every page. Same rules as the store's lib/store/navigation.ts and lib/cms/design.ts. */
const SITE_PARTS = ["announcement", "navbar", "footer", "product-page"];
const PART_NAMES: Record<string, string> = { announcement: "Top message strip", navbar: "Navbar", footer: "Footer", "product-page": "Product page" };
const LINK_KEYS = ["href", "buttonHref", "careHref", "shippingHref", "returnsHref", "abroadHref"];
const COLOUR_KEYS = ["background", "colour"];
const linkLike = (v: string) => /^(\/(?![/\\])|#|https?:\/\/|mailto:|tel:)/i.test(v.trim());

function linkOrColourProblem(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  for (const [key, child] of Object.entries(value)) {
    if (typeof child === "string" && child.trim()) {
      if (LINK_KEYS.includes(key) && !linkLike(child)) return `"${child.trim().slice(0, 60)}" is not a link. Use a page of the site or a full web address`;
      if (COLOUR_KEYS.includes(key) && !/^#[0-9a-f]{6}$/i.test(child)) return "Choose the colour again";
    }
    const inside = linkOrColourProblem(child);
    if (inside) return inside;
  }
  return null;
}

/** The first link or colour in the strip, navbar or footer that the site could not use. */
function sitePartProblem(sections: { type?: string; settings?: unknown; blocks?: { settings?: unknown }[] }[] = []) {
  for (const section of sections) {
    if (!SITE_PARTS.includes(section.type ?? "")) continue;
    const problem = linkOrColourProblem([section.settings, ...(section.blocks ?? []).map((b) => b.settings)]);
    if (problem) return `${PART_NAMES[section.type ?? ""]}: ${problem}.`;
  }
  return null;
}

const id = () => yup.string().trim().matches(/^[a-z0-9_-]{1,40}$/i, "Invalid id").required();
const type = () => yup.string().trim().matches(/^[a-z][a-z0-9-]{1,40}$/, "Invalid type").required();

const settings = () =>
  yup
    .mixed<Record<string, unknown>>()
    .default(() => ({}))
    .test("object", "Settings must be an object", (v) => v !== null && typeof v === "object" && !Array.isArray(v))
    .test("safe", 'Keys may not start with "$" or contain "."', (v) => !hasUnsafeKey(v));

export const pageSlugParams = yup.object({
  slug: yup.string().required().test("page", "Unknown page", isPageSlug),
});


/** Pixels between the sections of a page; null is as designed. */
const gap = () => yup.number().min(0).max(240).nullable().optional();

export const saveDraftSchema = yup.object({
  content: yup
    .object({
      sections: yup
        .array(
          yup.object({
            id: id(),
            type: type(),
            enabled: yup.boolean().default(true),
            settings: settings(),
            blocks: yup.array(yup.object({ id: id(), type: type(), settings: settings() })).max(50).default([]),
          }),
        )
        .max(40)
        .required(),
      seo: yup
        .object({ title: yup.string().trim().max(120).optional(), description: yup.string().trim().max(320).optional() })
        .default(undefined)
        .optional(),
      layout: yup
        .object({ gap: gap(), gapPhone: gap(), title: yup.string().trim().max(80).optional() })
        .default(undefined)
        .optional(),
    })
    .required()
    .test("size", "Page content is too large", (c) => JSON.stringify(c).length <= MAX_CONTENT_BYTES)
    .test("contact", (c, ctx) => {
      const problem = contactProblem(c?.sections) ?? socialProblem(c?.sections) ?? sitePartProblem(c?.sections);
      return problem ? ctx.createError({ message: problem }) : true;
    }),
});

export type SaveDraftInput = yup.InferType<typeof saveDraftSchema>;
