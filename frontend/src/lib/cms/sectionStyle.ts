import { colourOf, CREAM, BURGUNDY, INK, isDark, rule, within } from "./design";
import type { FieldDef, PageLayout, Section } from "./sections";

/**
 * How one section stands on its page: the space around it, its height, columns,
 * colours and buttons. Like the fonts, whatever is left as it is writes nothing,
 * so a section nobody has changed looks exactly as it was designed.
 *
 * The rules find the parts of a section by these classes:
 * section-head (title above a grid), section-words (any block of words),
 * section-panel (coloured panel), section-room (panel with space around its words),
 * section-grid and section-cols (photos in rows), section-own (keeps its own colours).
 */

/** Limits of the spaces, in pixels. */
export const SPACE = { min: 0, max: 240 } as const;
const TALL = { min: 50, max: 160 } as const;

const space = (name: string, label: string): FieldDef => ({ name, label, type: "space", initial: "", group: "Spacing and size", ...SPACE });
const tall = (name: string, label: string): FieldDef => ({ name, label, type: "range", initial: 100, group: "Spacing and size", ...TALL });
const colour = (name: string, label: string, group = "Colours"): FieldDef => ({ name, label, type: "colour", initial: "", group });
const columns = (name: string, label: string, most: number): FieldDef => ({
  name,
  label,
  type: "select",
  initial: "",
  group: "Spacing and size",
  options: [{ value: "", label: "As designed" }, ...Array.from({ length: most }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }))],
});

const WITHOUT_WORDS = ["video-banner", "world-photo"];
const HEAD = ["collection-more", "categories", "product-rail", "lookbook", "wedding-outfits"];
const GRID = [...HEAD, "collection-products", "collection-rows", "craftsmanship", "world", "image-with-text", "featured-collection", "wedding-opening", "wedding-ceremony", "world-opening", "world-story", "world-closing", "world-craft"];
const COLUMNS = ["collection-products", "collection-more", "categories", "product-rail", "craftsmanship", "wedding-outfits"];
const HEIGHT = ["hero", "video-banner", "featured-collection", "bridal-journey", "world", "image-with-text", "cta", "wedding-opening", "wedding-ceremony", "wedding-consultation", "world-opening", "world-photo", "world-story", "world-closing", "world-craft"];
const ROOM = ["featured-collection", "world", "image-with-text", "cta", "wedding-opening", "wedding-ceremony", "world-opening", "world-story", "world-closing", "world-craft"];
const GROUND = ["collection-products", "collection-rows", "collection-more", "categories", "featured-collection", "product-rail", "craftsmanship", "world", "image-with-text", "cta", "lookbook", "wedding-ceremony", "wedding-outfits"];
const BUTTONS = ["collection-products", "collection-rows", "collection-more", "hero", "featured-collection", "product-rail", "bridal-journey", "world", "image-with-text", "cta", "appointments", "wedding-opening", "wedding-outfits", "wedding-consultation", "world-story", "world-closing", "world-craft"];
/** Panels whose designed words are light, so a light colour behind them needs dark ones. */
const LIGHT_WORDS = ["cta", "wedding-ceremony"];

/** The style settings a kind of section has. */
export function styleFields(type: string): FieldDef[] {
  const has = (list: string[]) => list.includes(type);
  const words = !WITHOUT_WORDS.includes(type) && type !== "appointments";
  return [
    {
      name: "showOn",
      label: "Show on",
      type: "select",
      initial: "",
      group: "Spacing and size",
      options: [{ value: "", label: "Computers and phones" }, { value: "computer", label: "Computers only" }, { value: "phone", label: "Phones and tablets only" }],
    },
    space("spaceAbove", "Space above, computer"),
    space("spaceAbovePhone", "Space above, phone"),
    space("spaceBelow", "Space below, computer"),
    space("spaceBelowPhone", "Space below, phone"),
    ...(has(HEAD) ? [space("headGap", "Space under the heading, computer"), space("headGapPhone", "Space under the heading, phone")] : []),
    ...(has(GRID) ? [space("gridGap", "Space between photos, computer"), space("gridGapPhone", "Space between photos, phone")] : []),
    ...(has(ROOM) ? [space("room", "Space above and below the words, computer"), space("roomPhone", "Space above and below the words, phone")] : []),
    ...(has(COLUMNS) ? [columns("columns", "In a row, computer", 7), columns("columnsPhone", "In a row, phone", 4)] : []),
    ...(has(HEIGHT) ? [tall("tall", "Height, computer"), tall("tallPhone", "Height, phone")] : []),
    ...(words
      ? [
          {
            name: "align",
            label: "Words stand",
            type: "select",
            initial: "",
            group: "Spacing and size",
            options: [{ value: "", label: "As designed" }, { value: "left", label: "Left" }, { value: "center", label: "Middle" }, { value: "right", label: "Right" }],
          } satisfies FieldDef,
        ]
      : []),
    ...(has(GROUND) ? [colour("ground", "Background")] : []),
    // The World of Kesari panels have a text colour of their own already.
    ...(words && !(type.startsWith("world-")) ? [colour("headingColour", "Heading"), colour("textColour", "Text")] : []),
    ...(has(BUTTONS)
      ? [colour("buttonGround", "Button", "Button look"), colour("buttonText", "Button text", "Button look"), { ...space("buttonRound", "Round corners"), group: "Button look", max: 32 }]
      : []),
  ];
}

/** The settings of single sections that the page's own "space between sections" gives way to. */
export const OWN_SPACES = ["spaceAbove", "spaceAbovePhone", "spaceBelow", "spaceBelowPhone"] as const;

const SIDES: Record<string, [flex: string, left: string, right: string]> = {
  left: ["flex-start", "0", "auto"],
  center: ["center", "auto", "auto"],
  right: ["flex-end", "auto", "0"],
};

/** The rules for one section, or blank when it is as designed. `layout` is the page's own spacing. */
export function styleCss(selector: string, { type, settings: s }: Section, layout: PageLayout = {}): string {
  const offered = new Set(styleFields(type).map((f) => f.name));
  const value = (name: string) => (offered.has(name) ? s[name] : undefined);
  const px = (name: string, max: number = SPACE.max) => within(value(name), SPACE.min, max);
  const css: string[] = [];

  /** The sizes on one kind of screen. */
  const device = (end: "" | "Phone", gap: number | null) => {
    const out: string[] = [];
    const above = px(`spaceAbove${end}`) ?? (gap === null ? null : 0);
    const below = px(`spaceBelow${end}`) ?? gap;
    const root = `${selector}>:is(section,div)`;
    if (above !== null) out.push(rule(selector, [`padding-top:${above}px`]), rule(root, ["margin-top:0", "padding-top:0"]));
    if (below !== null) out.push(rule(selector, [`padding-bottom:${below}px`]), rule(root, ["margin-bottom:0", "padding-bottom:0"]));
    const head = px(`headGap${end}`);
    if (head !== null) out.push(rule(`${selector} .section-head`, [`padding-bottom:${head}px`]));
    const between = px(`gridGap${end}`);
    if (between !== null) out.push(rule(`${selector} :is(.section-grid,.shop-grid)`, [`--gap:${between}px`, `gap:${between}px`]));
    const room = px(`room${end}`);
    if (room !== null) out.push(rule(`${selector} .section-room`, [`padding-top:${room}px`, `padding-bottom:${room}px`]));
    const across = /^[1-7]$/.test(String(value(`columns${end}`) ?? "")) ? Number(value(`columns${end}`)) : 0;
    if (across) {
      const grid = `${selector} :is(.section-cols,.shop-grid)`;
      out.push(rule(grid, [`--across:${across}`, `grid-template-columns:repeat(${across},minmax(0,1fr))`, "width:auto", "margin-inline:0"]), rule(`${grid}>li`, ["grid-column:auto"]));
    }
    const height = within(value(`tall${end}`), TALL.min, TALL.max);
    if (height !== null && height !== 100) out.push(rule(selector, [`--tall:${height / 100}`]));
    if (value("showOn") === (end ? "computer" : "phone")) out.push(rule(selector, ["display:none"]));
    return out.join("");
  };
  const gap = (v: unknown) => within(v, SPACE.min, SPACE.max);
  const computer = device("", gap(layout.gap));
  const phone = device("Phone", gap(layout.gapPhone));

  const side = SIDES[String(value("align") ?? "")];
  if (side) {
    const words = `${selector} .section-words`;
    css.push(
      rule(words, [`text-align:${value("align")}`, `align-items:${side[0]}`]),
      rule(`${words} :is(h1,h2,h3,p,blockquote)`, [`margin-left:${side[1]}`, `margin-right:${side[2]}`]),
      rule(`${words}>div`, [`justify-content:${side[0]}`]),
      rule(`${words}>.action`, [`align-self:${side[0]}`]),
    );
  }

  const ground = colourOf(value("ground"));
  // Words nobody chose a colour for stay readable on the new background.
  const readable = ground && (isDark(ground) ? [CREAM, CREAM] : LIGHT_WORDS.includes(type) ? [BURGUNDY, INK] : null);
  const headings = colourOf(value("headingColour")) || (readable ? readable[0] : "");
  const text = colourOf(value("textColour")) || (readable ? readable[1] : "");
  const not = ":not(.section-own *)";
  if (ground) css.push(rule(`${selector},${selector} .section-panel`, [`background-color:${ground}`]));
  if (headings) css.push(rule(`${selector} :is(h1,h2,h3)${not}`, [`color:${headings}`]));
  if (text) css.push(rule(`${selector} :is(p,figcaption,.piece-name,.price,.price s,.tax-note,a:not(.action),.section-panel button:not(.action))${not}`, [`color:${text}`]));
  // In one colour, the row above the products still tells which is open.
  if (text && type === "collection-products") css.push(rule(`${selector} .section-panel :is(a:not([aria-current]),button[aria-pressed="false"])`, ["opacity:.7"]));

  const button = colourOf(value("buttonGround"));
  const label = colourOf(value("buttonText")) || (button ? (isDark(button) ? CREAM : BURGUNDY) : "");
  const round = px("buttonRound", 32);
  // The buttons that show one side of the outfits tell by their colour which is chosen.
  const buttons = `${selector} .action[class*="bg-"]:not([aria-pressed])`;
  css.push(rule(buttons, [...(button ? [`background-color:${button}`] : []), ...(label ? [`color:${label}`] : []), ...(round !== null ? [`border-radius:${round}px`] : [])]));
  if (button || label) css.push(rule(`${buttons}:hover`, ["opacity:.85"]));

  const all = css.join("") + (computer && `@media (min-width:1024px){${computer}}`) + (phone && `@media (max-width:1023.98px){${phone}}`);
  // A section with nothing to show leaves no empty band behind.
  return all && rule(selector, ["display:flow-root"]) + rule(`${selector}:not([data-section]):empty`, ["display:none"]) + all;
}
