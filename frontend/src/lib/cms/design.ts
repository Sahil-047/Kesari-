/**
 * The look an editor sets in the Studio (fonts, sizes, colours), and the one
 * place that turns it into CSS. Anything left as it is writes nothing, so a
 * site nobody has changed looks exactly as it was designed.
 *
 * Every value is checked here before it reaches the page: a font by its name in
 * the list, a number by its limits, a colour by its form.
 */

export type FontChoice = {
  /** A value of FONTS; blank follows the rest of the site. */
  font?: string;
  weight?: string;
  italic?: boolean;
  /** Blank as designed, "none" normal letters, or capitals. */
  caps?: string;
  /** Space between letters, in hundredths of the text size. */
  spacing?: number | null;
  /** Percent of the designed size, on a computer and on a phone. */
  size?: number;
  phone?: number;
};

type Font = { value: string; label: string; css: string; weights: readonly string[]; italic?: boolean; plain?: boolean };

const ALL = ["400", "500", "600", "700"] as const;
const LIGHT = ["300", ...ALL] as const;
const ONE = ["400"] as const;
const serif = (value: string, label: string, weights: readonly string[], italic = false): Font => ({ value, label, css: `var(--font-${value}), "Times New Roman", Times, serif`, weights, italic });
const sans = (value: string, label: string, weights: readonly string[], italic = true): Font => ({ value, label, css: `var(--font-${value}), system-ui, sans-serif`, weights, italic });
const script = (value: string, label: string, weights: readonly string[] = ONE): Font => ({ value, label, css: `var(--font-${value}), cursive`, weights });

/** The typefaces on offer; their files are in lib/fonts.ts. */
export const FONTS: { label: string; fonts: Font[] }[] = [
  {
    label: "Classic",
    fonts: [
      serif("cormorant", "Cormorant Garamond", ALL, true),
      serif("playfair", "Playfair Display", ALL, true),
      serif("bodoni", "Bodoni Moda", ALL, true),
      serif("garamond", "EB Garamond", ALL, true),
      serif("lora", "Lora", ALL, true),
      serif("fraunces", "Fraunces", LIGHT, true),
      serif("cinzel", "Cinzel", ALL),
      serif("marcellus", "Marcellus", ONE),
      serif("italiana", "Italiana", ONE),
      serif("prata", "Prata", ONE),
      serif("dm-serif", "DM Serif Display", ONE, true),
      serif("gilda", "Gilda Display", ONE),
      serif("cas-olgans", "Cas Olgans", ONE),
    ],
  },
  {
    label: "Modern",
    fonts: [
      sans("geist-sans", "Geist", LIGHT, false),
      sans("jost", "Jost", LIGHT),
      sans("montserrat", "Montserrat", LIGHT),
      sans("poppins", "Poppins", LIGHT),
      sans("dm-sans", "DM Sans", LIGHT),
      sans("raleway", "Raleway", LIGHT),
      sans("josefin", "Josefin Sans", LIGHT),
      sans("tenor", "Tenor Sans", ONE, false),
      sans("lato", "Lato", ["300", "400", "700"]),
    ],
  },
  {
    label: "Handwritten",
    fonts: [
      script("great-vibes", "Great Vibes"),
      script("parisienne", "Parisienne"),
      script("pinyon", "Pinyon Script"),
      script("allura", "Allura"),
      script("tangerine", "Tangerine", ["400", "700"]),
    ],
  },
];
const FONT_BY_VALUE = new Map(FONTS.flatMap((g) => g.fonts).map((f) => [f.value, f]));
export const fontOf = (value: unknown) => FONT_BY_VALUE.get(String(value ?? ""));

export const WEIGHTS: Record<string, string> = { "300": "Light", "400": "Regular", "500": "Medium", "600": "Semi bold", "700": "Bold" };
export const LETTERS = [
  { value: "none", label: "Normal" },
  { value: "uppercase", label: "CAPITALS" },
  { value: "capitalize", label: "First Letters" },
] as const;
/** Limits of the sliders, and what is accepted from the saved page. */
export const SIZE = { min: 60, max: 200 } as const;
export const SPACING = { min: -5, max: 40 } as const;

/** The house's own colours, offered first in the Studio. */
export const HOUSE_COLOURS = [
  { label: "Cream", value: "#fbf7ee" },
  { label: "White", value: "#ffffff" },
  { label: "Champagne", value: "#eadfc8" },
  { label: "Gold", value: "#c7a45f" },
  { label: "Rose", value: "#8a3348" },
  { label: "Burgundy", value: "#5b1a2c" },
  { label: "Black", value: "#2a211e" },
] as const;
export const [CREAM, , , , , BURGUNDY, INK] = HOUSE_COLOURS.map((c) => c.value);

/* ---------------------------------------------------------------- values */

export const within = (v: unknown, min: number, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : null);
/** A percentage as a factor: 120 is 1.2; anything else is 1. */
export const factor = (v: unknown, min: number = SIZE.min, max: number = SIZE.max) => (within(v, min, max) ?? 100) / 100;
export const colourOf = (v: unknown) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : "");

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a: string, b: string, share: number) => {
  const to = channels(b);
  return `#${channels(a)
    .map((c, i) => Math.round(c + (to[i] - c) * share).toString(16).padStart(2, "0"))
    .join("")}`;
};
const light = (hex: string) => {
  const [r, g, b] = channels(hex).map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const isDark = (hex: string) => light(hex) < 0.3;

/* ------------------------------------------------------------------- css */

export const rule = (selector: string, declarations: string[]) => (declarations.length ? `${selector}{${declarations.join(";")}}` : "");
/** A value for phones and tablets, and another from a computer's width up. */
const both = (selector: string, phone: string[], computer: string[]) => rule(selector, phone) + (computer.length ? `@media (min-width:1024px){${rule(selector, computer)}}` : "");

/** Typeface, weight, slant, capitals and spacing. */
function letters(t: FontChoice): string[] {
  const font = fontOf(t.font);
  const spacing = within(t.spacing, SPACING.min, SPACING.max);
  return [
    ...(font ? [`font-family:${font.css}`] : []),
    ...(t.weight && t.weight in WEIGHTS ? [`font-weight:${t.weight}`] : []),
    ...(t.italic ? ["font-style:italic"] : []),
    ...(LETTERS.some((l) => l.value === t.caps) ? [`text-transform:${t.caps}`] : []),
    ...(spacing === null ? [] : [`letter-spacing:${spacing / 100}em`]),
  ];
}

/** The same for headings and names, whose lines stand close: handwritten letters reach further up and down. */
const heading = (t: FontChoice) => [...letters(t), ...(fontOf(t.font)?.css.endsWith("cursive") ? ["line-height:1.3"] : [])];

const resized = (t: FontChoice) => factor(t.phone) !== 1 || factor(t.size) !== 1;

/** Size factors of one part of the site, where they differ from the design. */
function sizes(selector: string, t: FontChoice, names: string[], always = false) {
  const phone = factor(t.phone);
  const computer = factor(t.size);
  if (!always && !resized(t)) return "";
  const set = (n: number) => names.map((name) => `${name}:${n}`);
  return both(selector, set(phone), set(computer));
}

const sized = (...steps: string[]) => steps.map((s) => `[class*="text-${s}"]`).join(",");
const BIG = sized("hero", "banner");
const SMALL = sized("h4", "h3");
const HEADINGS = `.display,${sized("title", "display")},${SMALL},${BIG}`;
/** A price is never a heading, however large it is. */
const NOT_PRICE = ":not(.price)";
const BUTTONS = ".btn,.text-link,.action";
/** The small lines above headings, status labels and captions of the pages (not of the navbar or footer). */
const LINES = `:where(main) :is(.small-line,.eyebrow,.chip,.field-label,${sized("fine", "meta")})`;

/** Selectors shared by the Studio preview and storefront. More specific choices
 * follow shared ones, so resetting one part restores the wider setting. */
export const PRODUCT_FOLDS = [
  ["details", "Product details"],
  ["stylist", "Contact our stylist"],
  ["care", "Care guide"],
  ["shipping", "Shipping and return"],
  ["disclaimer", "Disclaimer"],
] as const;

const foldText = ":is(.pdp-body, .pdp-body :where(dt,dd,h2,p,li,a))";
export const PRODUCT_TYPE = [
  { name: "nameFont", label: "Product name", target: ".piece-name" },
  { name: "priceFont", label: "Price", target: ".price" },
  { name: "metaFont", label: "Breadcrumb, tax and availability", target: ":is(.pdp-meta, .tax-note, .pdp-status, .pdp-status > *)" },
  { name: "descriptionFont", label: "Description", target: ".pdp-description" },
  { name: "optionsFont", label: "Sizes, options and add-ons", target: "fieldset :is(label,legend,button,#size-label,p)" },
  { name: "deliveryFont", label: "Delivery estimate", target: ".pdp-delivery :is(p,button,input)" },
  { name: "actionsFont", label: "Consultation, cart and enquiry", target: ":is(.pdp-consult, .pdp-sticky > .action)" },
  { name: "foldHeadingFont", label: "All accordion headings", target: "details[data-fold] > summary" },
  { name: "foldTextFont", label: "All accordion text", target: foldText },
  ...PRODUCT_FOLDS.flatMap(([id, title]) => [
    { name: `${id}HeadingFont`, label: `${title} · heading`, target: `details[data-fold="${id}"] > summary` },
    { name: `${id}TextFont`, label: `${title} · text`, target: `details[data-fold="${id}"] ${foldText}` },
  ]),
  { name: "servicesFont", label: "Stylist services", target: "details[data-fold] .pdp-services li" },
  { name: "contactFont", label: "Stylist contact buttons", target: "details[data-fold] .pdp-contacts a" },
  { name: "hoursFont", label: "Opening hours", target: "details[data-fold] .pdp-hours" },
];

export function productTypeCss(choice: (name: string) => FontChoice): string {
  return PRODUCT_TYPE.map(({ name, target }) => {
    const selector = `[data-page="product"] .pdp-panel ${target}`;
    const type = choice(name);
    return rule(selector, heading(type)) + sizes(selector, type, ["--size-text", "--size-small", "--size-button"]);
  }).join("");
}

/** The fonts of one page or one section, over those of the whole site. */
export type PartFonts = { headings: FontChoice; text: FontChoice; buttons: FontChoice };

/**
 * Fonts for everything inside `selector`. A typeface chosen for the text leaves the
 * headings and buttons as they are: they are given their own back, at no specificity, so
 * any choice made for headings or buttons still wins.
 */
export function partCss(selector: string, { headings, text, buttons }: PartFonts): string {
  const font = fontOf(text.font);
  return [
    rule(selector, [...(font ? [`--store-serif:${font.css}`] : []), ...letters(text)]),
    keepHeadings(selector, text),
    keep(`${selector} :is(${BUTTONS})`, text, `var(--site-text,${DESIGNED})`),
    sizes(selector, text, ["--size-text"]),
    rule(`${selector} :is(${HEADINGS})${NOT_PRICE}`, heading(headings)),
    sizes(`${selector} :is(${HEADINGS})${NOT_PRICE}`, headings, ["--size-heading", "--size-small", "--size-title"]),
    breaks(`${selector} :is(${HEADINGS})`, headings),
    rule(`${selector} :is(${BUTTONS})`, letters(buttons)),
    sizes(`${selector} :is(${BUTTONS})`, buttons, ["--size-button", "--size-text"]),
  ].join("");
}

const DESIGNED = fontOf("cormorant")!.css;
/** These keep their typeface, capitals and slant when only the text around them changes. */
const keep = (selector: string, text: FontChoice, typeface: string) =>
  rule(`:where(${selector})`, [
    ...(fontOf(text.font) ? [`font-family:${typeface}`] : []),
    ...(text.caps ? ["text-transform:none"] : []),
    ...(text.italic ? ["font-style:normal"] : []),
  ]);
const keepHeadings = (selector: string, text: FontChoice) => keep(`${selector} :is(${HEADINGS})`, text, DESIGNED);

/** Headings made much larger break a word too long for its place, instead of running over their neighbours. */
const breaks = (selector: string, ...t: FontChoice[]) => (t.some((x) => Math.max(factor(x.size), factor(x.phone)) > 1.2) ? rule(selector, ["overflow-wrap:break-word"]) : "");

/** The pages without sections, whose fonts can differ from the rest of the site (their `data-page`). */
export const FONT_PAGES = [
  { value: "shop", label: "Shop and collection pages" },
  { value: "product", label: "Product page" },
  { value: "bag", label: "Bag and wishlist" },
  { value: "appointments", label: "Appointments page" },
  { value: "help", label: "Questions and policies" },
] as const;

export type Design = {
  title: FontChoice;
  headings: FontChoice;
  small: FontChoice;
  text: FontChoice;
  buttons: FontChoice;
  names: FontChoice;
  tiles: FontChoice;
  prices: FontChoice;
  lines: FontChoice;
  pages: ({ page: string } & PartFonts)[];
  strip: { font: FontChoice; background: unknown; colour: unknown; hidden: boolean };
  navbar: { font: FontChoice; background: unknown; colour: unknown; logoSize: unknown; height: unknown; menuBelow: boolean; scrollsAway: boolean };
  footer: { font: FontChoice; nameFont: FontChoice; background: unknown; colour: unknown };
};

/** Words on a panel of the given colour: the chosen one, or the house colour that reads well on it. */
const wordsOn = (background: string, chosen: string, dark: string) => chosen || (isDark(background) ? CREAM : dark);

/**
 * The colours chosen for one panel of a page, as its style: the house colours are redefined
 * inside it, so its heading, text and button all follow. `ground` is the panel's designed colour.
 */
export function panelColours(background: unknown, colour: unknown, ground: string): Record<string, string> | undefined {
  const chosen = colourOf(colour);
  const behind = colourOf(background) || (chosen ? ground : "");
  if (!behind) return undefined;
  const dark = isDark(behind);
  const words = chosen || (dark ? CREAM : "");
  // The opening panel is dark as designed, so its words are the "ivory" of the house.
  if (isDark(ground)) return { backgroundColor: behind, "--ivory": chosen || (dark ? CREAM : BURGUNDY) };
  return {
    backgroundColor: behind,
    ...(words ? { "--burgundy": words, "--ink": words, "--ink-muted": mix(words, behind, 0.25), "--rose": mix(words, behind, 0.25), "--ivory": behind } : {}),
  };
}

/** The stylesheet for everything set in the Studio. */
export function designCss(d: Design): string {
  const css: string[] = [];

  /* Fonts. The later rules win, so the opening title starts from the headings, and each part keeps its own. */
  const text = fontOf(d.text.font);
  if (text) css.push(`html{--store-serif:${text.css};--site-text:${text.css}}`, `:where(footer.site-footer :is(h2,.footer-name)){font-family:${DESIGNED}}`);
  css.push(rule("main", letters({ ...d.text, font: "" })), keepHeadings("main", d.text));
  css.push(rule(`:is(${HEADINGS}):where(${NOT_PRICE})`, heading(d.headings)), rule(`:is(${SMALL}):where(${NOT_PRICE})`, heading(d.small)), rule(BIG, heading(d.title)), rule(BUTTONS, letters(d.buttons)));
  css.push(rule(LINES, letters(d.lines)), rule(".tile-name", heading(d.tiles)), rule(".piece-name", heading(d.names)), rule(".price", letters(d.prices)));
  css.push(rule(".site-strip p", letters(d.strip.font)));
  css.push(rule(".nav-type .nav-text,.nav-type .nav-text :is(a,p,button,summary,span)", letters(d.navbar.font)));
  css.push(rule("footer.site-footer,footer.site-footer :is(h2,p,a,button,input,li,span)", letters(d.footer.font)));
  css.push(rule("footer.site-footer p.footer-name", letters(d.footer.nameFont)));

  /* Sizes. The navbar, strip and footer have their own, so a size set for the pages leaves them alone. */
  const apart = [d.headings, d.text, d.buttons].some(resized);
  css.push(
    sizes(":root", d.title, ["--size-title"]),
    sizes(":root", d.headings, ["--size-heading"]),
    sizes(":root", d.small, ["--size-small"]),
    breaks(`${HEADINGS},.tile-name`, d.title, d.headings, d.small, d.tiles),
    sizes(":root", d.text, ["--size-text"]),
    sizes(":root", d.buttons, ["--size-button"]),
    sizes(LINES, d.lines, ["--size-text"]),
    sizes(".tile-name", d.tiles, ["--size-text", "--size-small"]),
    sizes(".piece-name", d.names, ["--size-text", "--size-small"]),
    sizes(".price", d.prices, ["--size-text"]),
    sizes(".price", d.prices, ["--size-small"], resized(d.headings) || resized(d.small)),
    ...d.pages.map((p) => partCss(`[data-page="${p.page}"]`, p)),
    sizes(".site-strip", d.strip.font, ["--size-text"], apart),
    sizes(".nav-text", d.navbar.font, ["--size-text", "--size-button"], apart),
    sizes(".site-footer", d.footer.font, ["--size-text", "--size-heading", "--size-button"], apart),
    sizes(".site-footer", d.footer.nameFont, ["--size-name"]),
  );

  /* The navbar's height: tall enough for its logo, and for a menu on a line of its own. The pages measure themselves by it. */
  const logo = factor(d.navbar.logoSize, 50, 220);
  const height = factor(d.navbar.height, 70, 200);
  const rem = (px: number) => `${Math.round(px) / 16}rem`;
  const menuLine = d.navbar.menuBelow ? Math.max(44, 30 * factor(d.navbar.font.size)) : 0;
  if (logo !== 1) css.push(`:root{--logo:${logo}}`);
  if (logo !== 1 || height !== 1 || menuLine)
    css.push(both(":root", [`--header-h:${rem(Math.max(64 * height, 40 * logo + 16))}`], [`--header-h:${rem(Math.max(84 * height, 54.4 * logo + 20) + menuLine)}`]));
  if (d.navbar.scrollsAway) css.push(":root{--header-offset:0px}");
  const strip = Math.max(factor(d.strip.font.phone), factor(d.strip.font.size), 1);
  if (d.strip.hidden) css.push(":root{--announce-h:0rem}");
  else if (strip > 1) css.push(`:root{--announce-h:${rem(36 * strip)}}`);

  /* Colours. Each part redefines the house colours inside itself, so its menus, lines and buttons all follow. */
  const bar = colourOf(d.navbar.background);
  const barText = colourOf(d.navbar.colour);
  if (bar || barText) {
    const ground = bar || CREAM;
    const own = barText || (isDark(ground) ? CREAM : "");
    css.push(
      rule(".site-nav", [
        `--ivory:${ground}`,
        `--champagne:${mix(ground, own || INK, 0.12)}`,
        ...(own
          ? [`--ink:${own}`, `--burgundy:${own}`, `--rose:${mix(own, ground, 0.3)}`, `--ink-muted:${mix(own, ground, 0.25)}`, `--gold-deep:${mix(own, ground, 0.2)}`, `--hairline:${mix(ground, own, 0.18)}`]
          : []),
      ]),
    );
  }
  const panel = (selector: string, background: unknown, colour: unknown) => {
    const chosen = colourOf(colour);
    const ground = colourOf(background) || (chosen ? BURGUNDY : "");
    if (!ground) return;
    const ink = wordsOn(ground, chosen, BURGUNDY);
    css.push(rule(selector, [`--burgundy:${ground}`, `--ivory:${ink}`, `--champagne:${mix(ink, ground, 0.15)}`]));
  };
  panel(".site-strip", d.strip.background, d.strip.colour);
  panel(".site-footer", d.footer.background, d.footer.colour);

  return css.join("");
}
