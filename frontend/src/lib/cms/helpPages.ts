import { FAQ_CATEGORIES, sizingGuidance } from "@/lib/store/faq";
import { policies } from "@/lib/store/policies";
import { policySections } from "@/lib/store/policySections";

export type PolicyBlock = string | { heading: string } | { list: string[] };

/** Turns structured policy blocks into plain text for the CMS editor (`##` heading, `- ` bullets). */
export function serializePolicyBlocks(blocks: PolicyBlock[]): string {
  return blocks
    .map((b) => {
      if (typeof b === "string") return b;
      if ("heading" in b) return `## ${b.heading}`;
      return b.list.map((item) => `- ${item}`).join("\n");
    })
    .join("\n\n");
}

/** Parses CMS policy text back into paragraphs, subheadings (`## `) and bullet lists (`- `). */
export function parsePolicyBlocks(text: string): PolicyBlock[] {
  const blocks: PolicyBlock[] = [];
  for (const chunk of text.split(/\n{2,}/)) {
    const trimmed = chunk.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith("## ")) {
      blocks.push({ heading: trimmed.slice(3).trim() });
      continue;
    }
    const lines = trimmed.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.every((l) => l.startsWith("- ") || l.startsWith("• "))) {
      blocks.push({ list: lines.map((l) => l.replace(/^[-•]\s+/, "")) });
    } else {
      blocks.push(lines.join(" "));
    }
  }
  return blocks;
}

export const FAQ_DEFAULTS = {
  title: "Frequently asked questions",
  eyebrow: "Kesari by Bhumika Patel",
  topicsTitle: "How may we assist you?",
  topicsIntro:
    "We believe every special occasion deserves a thoughtful experience. Explore our frequently asked questions to learn more about our collections, customisation, measurements, orders, shipping and customer care.",
  footerTitle: "Still need assistance?",
  closingEyebrow: "Kesari by Bhumika Patel",
  closingQuote: "Crafted with artistry. Created for your special moments.",
} as const;

export const POLICIES_DEFAULTS = {
  eyebrow: "Kesari by Bhumika Patel",
  title: "Website Policies",
  lede: "A guide to caring for your ensemble and understanding our shipping, exchange, fitting and international order policies.",
  contactTitle: "Contact Client Care",
  contactNote: "For help with an existing order, please include your order number.",
} as const;

export const CLIENT_CARE_DEFAULTS = {
  title: "Client Care",
  sizeGuideTitle: "Size guide",
  sizeGuideNote: "Body measurements in inches. Every piece is finished by hand, so the atelier confirms your measurements before cutting.",
  madeToMeasureTitle: "Made-to-measure orders",
  madeToMeasureBody: sizingGuidance.join("\n\n"),
  contactTitle: "Contact Client Care",
  contactNote: "For help with an existing order, please include your order number.",
} as const;

export const APPOINTMENTS_DEFAULTS = {
  title: "Book a Private Consultation",
  body: "Meet the atelier over video, from wherever you are.",
  buttonLabel: "Request this consultation",
  thanksTitle: "Thank you",
} as const;

export function faqStart() {
  return {
    sections: [
      { id: "faq-intro", type: "faq-intro", enabled: true, settings: { ...FAQ_DEFAULTS, image: null }, blocks: [] },
      ...FAQ_CATEGORIES.map((cat) => ({
        id: `faq-${cat.id}`,
        type: "faq-category",
        enabled: true,
        settings: { title: cat.title, anchor: cat.id },
        blocks: cat.questions.map((q) => ({
          id: `q-${q.id}`,
          type: "question",
          settings: {
            question: q.question,
            answer: q.answer.join("\n\n"),
            linkLabel: q.link?.label ?? "",
            linkHref: q.link?.href ?? "",
          },
        })),
      })),
    ],
  };
}

export function policiesStart() {
  return {
    sections: [
      { id: "policies-intro", type: "policies-intro", enabled: true, settings: { ...POLICIES_DEFAULTS }, blocks: [] },
      ...policySections.map((sec) => ({
        id: `policy-${sec.id}`,
        type: "policy-section",
        enabled: true,
        settings: { title: sec.title, anchor: sec.id, body: serializePolicyBlocks(policies[sec.id]) },
        blocks: [],
      })),
    ],
  };
}

export function clientCareStart() {
  return {
    sections: [
      { id: "client-care-page", type: "client-care-page", enabled: true, settings: { ...CLIENT_CARE_DEFAULTS }, blocks: [] },
    ],
  };
}

export function appointmentsStart() {
  return {
    sections: [
      { id: "appointments-page", type: "appointments-page", enabled: true, settings: { ...APPOINTMENTS_DEFAULTS, image: null }, blocks: [] },
    ],
  };
}
