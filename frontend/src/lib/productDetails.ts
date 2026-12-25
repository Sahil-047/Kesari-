/**
 * Product details are typed or pasted as free text in the Studio and stored as a list of text blocks.
 * The product page and the Studio's preview both sort that text here into labelled rows, loose notes and care.
 */
export type DetailRow = { label: string; value: string };
export type DetailGroup = { title: string; rows: DetailRow[] };
export type SortedDetails = { groups: DetailGroup[]; notes: string[]; care: string[] };

/** The API's limits for the stored list. */
export const DETAILS_MAX_BLOCKS = 50;
const BLOCK_MAX = 500;

/* ------------------------------------------------------ text <-> storage */

/** Splits text at line ends, then sentences, then words, into pieces the API accepts. */
function fit(text: string): string[] {
  if (text.length <= BLOCK_MAX) return [text];
  const head = text.slice(0, BLOCK_MAX);
  const at = [head.lastIndexOf("\n"), head.lastIndexOf(". ") + 1, head.lastIndexOf(" ")].find((i) => i > 0) ?? BLOCK_MAX;
  return [text.slice(0, at).trim(), ...fit(text.slice(at).trim())].filter(Boolean);
}

/** Text to the stored list: one entry for each block between empty lines. */
export function detailsToList(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n[^\S\n]*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .flatMap(fit);
}

/** The stored list back to text. Single lines stay together; blocks of several lines get an empty line around them. */
export function detailsToText(list: string[]): string {
  return list.reduce((text, item, i) => {
    if (!i) return item;
    return `${text}${item.includes("\n") || list[i - 1].includes("\n") ? "\n\n" : "\n"}${item}`;
  }, "");
}

/* --------------------------------------------------------------- sorting */

/** Words that make up a label ("Blouse Fabric"), to recognise one written without a colon. */
const LABEL_WORDS = new Set(
  `fabric fabrics material materials composition colour colours color colors work embroidery handwork craft technique print pattern
  lining border pallu neckline neck sleeve sleeves back closure fit silhouette length width height weight size set includes contents
  saree sari blouse lehenga skirt dupatta choli bustier jacket cape kurta kurti bundi sherwani bandhgala trousers trouser pants churidar
  dhoti gown dress top bottom belt stole shawl potli occasion origin care wash instructions detailing details detail & and`.split(/\s+/),
);
const isLabel = (s: string) => {
  const words = s.toLowerCase().split(/\s+/);
  return words.length <= 4 && words.every((w) => LABEL_WORDS.has(w));
};

const CARE_LABEL = /^(?:(?:garment |fabric )?care|wash(?:ing)?)(?: (?:instructions?|guide|details?))?$/i;
const CARE_LINE = /\b(?:dry[- ]?clean|(?:hand|machine)[- ]?wash|do not (?:wash|bleach|iron|wring|tumble)|(?:steam|cool|warm) iron)/i;
/** "Pure Silk", "Raw silk": a line that only names a cloth. */
const CLOTH = /^(?:[a-z-]+ ){0,2}(?:silk|cotton|net|velvet|organza|georgette|chiffon|linen|crepe|satin|wool|brocade|tissue|tulle|chanderi)$/i;
/** The section's own name, pasted along with its text. */
const OWN_TITLE = /^(?:product )?(?:details|specifications?|information)$/i;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function byColon(s: string): DetailRow | null {
  const m = s.match(/^([^:：]{1,60}?)\s*[:：]\s*(\S.*)$/);
  if (!m || !/[a-z]/i.test(m[1]) || m[1].split(/\s+/).length > 6) return null;
  // A ratio, a time or a web address is not a label.
  if (m[2].startsWith("//") || (/\d$/.test(m[1]) && /^\d/.test(m[2]))) return null;
  return { label: m[1], value: m[2] };
}

/** "Fabric: Raw silk", a row copied from a table, or "Fabric - Raw silk". */
function labelled(s: string): DetailRow | null {
  const colon = byColon(s);
  if (colon) return colon;
  const cell = s.match(/^([^\t|=]{1,60}?)\s*(?:\t|\s\|\s|\s=\s)\s*(\S.*)$/);
  if (cell) return { label: cell[1], value: cell[2] };
  const dash = s.match(/^(.{1,60}?)\s+[-–—]\s+(\S.*)$/);
  return dash && isLabel(dash[1]) ? { label: dash[1], value: dash[2] } : null;
}

/** Lines without bullets or numbering; several details written on one line are taken apart. */
const toLines = (text: string) =>
  text
    .replace(/\r\n?/g, "\n")
    .replace(/\*\*/g, "")
    .split("\n")
    .flatMap((line) => line.split(/[•●▪◦]|[;,.]\s+(?=[A-Z][^:;,.]{0,39}:\s)/).filter((part, i, all) => all.length === 1 || part.trim()))
    .map((line) => line.trim().replace(/^(?:[-–—*·✓]|\d{1,2}[.)])\s+/, "").replace(/[;,]$/, "").trim());

export function sortDetails(details: string[] | string): SortedDetails {
  const lines = toLines(typeof details === "string" ? details : detailsToText(details));
  const groups: DetailGroup[] = [{ title: "", rows: [] }];
  const notes: string[] = [];
  const care: string[] = [];
  const once = (list: string[], s: string) => void (list.includes(s) || list.push(s));

  const open = (title: string) => groups.push({ title: OWN_TITLE.test(title) ? "" : capital(title), rows: [] });
  const add = (label: string, value: string) => {
    if (CARE_LABEL.test(label)) return once(care, value);
    const { rows } = groups[groups.length - 1];
    if (!rows.some((r) => r.label === capital(label) && r.value === value)) rows.push({ label: capital(label), value });
  };

  // A label on its own line, waiting for the value on the next.
  let waiting = "";
  lines.forEach((line, i) => {
    if (!line) {
      // An empty line ends a titled group once it has rows.
      const last = groups[groups.length - 1];
      if (!waiting && last.title && last.rows.length) open("");
      if (CARE_LABEL.test(waiting) && care.length) waiting = "";
      return;
    }

    const row = labelled(line);
    if (row) {
      // "Fabric details" followed by "Skirt: Net" was a title, not a label.
      if (waiting && !CARE_LABEL.test(waiting)) open(waiting);
      waiting = "";
      const inner = byColon(row.value);
      if (inner && !CARE_LABEL.test(row.label)) {
        open(row.label);
        add(inner.label, inner.value);
      } else add(row.label, row.value);
      return;
    }

    const bare = line.replace(/\s*[:：]$/, "");
    if (OWN_TITLE.test(bare)) return;
    const colon = bare !== line;
    const next = lines.slice(i + 1).find(Boolean) ?? "";
    // Without a colon it is a label only if what follows can be its value.
    const label = colon || (isLabel(line) && Boolean(next) && (!isLabel(next) || /details?$/i.test(line)));

    if (waiting && CARE_LABEL.test(waiting) && !label) return once(care, line);
    if (waiting && !colon && !CARE_LABEL.test(waiting) && !(label && /details?$/i.test(waiting))) {
      add(waiting, line);
      waiting = "";
      return;
    }
    if (label) {
      if (waiting && !CARE_LABEL.test(waiting)) open(waiting);
      waiting = bare;
      return;
    }
    once(CARE_LINE.test(line) ? care : notes, line);
  });
  if (waiting && !CARE_LABEL.test(waiting)) once(notes, waiting);

  // A cloth named on its own is the fabric, unless the text already says what the fabric is.
  if (!groups.some((g) => /fabric|material/i.test(g.title) || g.rows.some((r) => /fabric|material/i.test(r.label)))) {
    const cloth = notes.filter((n) => CLOTH.test(n));
    if (cloth.length) {
      groups[0].rows.unshift({ label: "Fabric", value: cloth.join(", ") });
      return { groups: groups.filter((g) => g.rows.length), notes: notes.filter((n) => !cloth.includes(n)), care };
    }
  }
  return { groups: groups.filter((g) => g.rows.length), notes, care };
}
