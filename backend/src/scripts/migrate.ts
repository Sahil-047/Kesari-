/**
 * Brings any database (an empty one, or production on the previous schema)
 * to the current catalogue model. One command, safe to re-run.
 *
 *   npm run migrate              # dry run: prints what would change, writes nothing
 *   npm run migrate -- --apply   # makes the changes
 *
 * Steps, in master-tree order:
 *   1 Media       library records get kind/folder/tags
 *   2 Terms       crafts, occasions, colours, fabrics from the launch seed (only missing ones)
 *   3 Categories  top-level categories + the Menswear subcategories; old starter
 *                 categories (sherwani, kurta, lehenga…) are merged into them
 *   4 Products    old-schema products are converted in place, keeping their
 *                 own name, price, photos and copy; seed data only fills gaps;
 *                 menswear pieces move into their subcategory
 *   5 Collections only cleaned of missing product references (never created)
 *   6 Library     every image/film used by a product, category, craft or
 *                 collection gets a Files record named after it; storefront
 *                 files (/images/…) are registered in place, nothing is copied
 *   7 Pages       old CMS content is kept under `legacy`; Site settings keep
 *                 the WhatsApp/phone/email
 *
 * Nothing written by the current Studio is overwritten, and nothing with
 * content is deleted: old page content is kept under `legacy`, and only
 * empty starter categories are removed after their products have moved.
 */
import { Types, type AnyBulkWriteOperation } from "mongoose";
import { ListObjectsV2Command } from "@aws-sdk/client-s3";
import config from "../config/index.js";
import { getStorage } from "../lib/aws/s3.js";
import { publicUrlFor } from "../util/helper/s3.js";
import { connectMongo, disconnectMongo } from "../lib/mongoose/index.js";
import { revalidateStorefront } from "../lib/storefront/revalidate.js";
import logger from "../lib/winston/logger.js";
import CategoryModel from "../model/category.model.js";
import CollectionModel from "../model/collection.model.js";
import MediaModel from "../model/media.model.js";
import PageModel from "../model/page.model.js";
import ProductModel from "../model/product.model.js";
import TermModel from "../model/term.model.js";
import seed from "../seed/catalogue.json" with { type: "json" };
import seedPages from "../seed/pages.json" with { type: "json" };
import { TermKindEnum } from "../util/enum/catalogue.enum.js";
import { PageSlugEnum } from "../util/enum/page.enum.js";
import { AvailabilityEnum, PRODUCT_SIZE_LABELS, ProductStatusEnum } from "../util/enum/product.enum.js";
import { slugify } from "../util/helper/slug.js";

const APPLY = process.argv.includes("--apply");
type Doc = Record<string, unknown> & { _id: Types.ObjectId };
type Id = Types.ObjectId;

const changes: string[] = [];
/** Records a change; runs it only with --apply. */
async function change(description: string, run: () => Promise<unknown>) {
  changes.push(description);
  if (APPLY) await run();
}

const image = (url?: string) => (url ? { url, kind: "image" as const, alt: "" } : undefined);
const str = (v: unknown) => (typeof v === "string" ? v : "");

/* ------------------------------------------------------------ 0 Rebase */

/** Media proxy URLs (…/img/<key>) point at the API that serves them. */
const PROXY = /^https?:\/\/[^/]+\/img\//;

/**
 * Data copied between environments (e.g. production products imported into a
 * local database) carries the other environment's media host. Rewrites every
 * /img/ proxy URL to this environment's AWS_S3_PUBLIC_URL; a no-op where they
 * already match, so production stays untouched.
 */
async function rebaseUrls() {
  const base = config.awsConfig.publicUrl?.replace(/\/$/, "");
  if (!base || !base.endsWith("/img")) return;
  const fix = (u: unknown) => (typeof u === "string" && PROXY.test(u) && !u.startsWith(`${base}/`) ? u.replace(PROXY, `${base}/`) : u);
  const fixRef = <T extends { url?: unknown; poster?: unknown } | null | undefined>(m: T): T =>
    m && typeof m === "object" ? ({ ...m, url: fix(m.url), ...(m.poster !== undefined && { poster: fix(m.poster) }) } as T) : m;

  let n = 0;
  const targets: [typeof ProductModel.collection, (d: Doc) => Record<string, unknown>][] = [
    [ProductModel.collection, (d) => ({
      media: Array.isArray(d.media) ? (d.media as Ref[]).map(fixRef) : d.media,
      images: Array.isArray(d.images) ? (d.images as Ref[]).map(fixRef) : d.images,
      video: fix(d.video),
      videoPoster: fix(d.videoPoster),
      sizeGuideImage: fix(d.sizeGuideImage),
    })],
    [CategoryModel.collection, (d) => ({ image: fixRef(d.image as Ref) })],
    [TermModel.collection, (d) => ({ image: fixRef(d.image as Ref) })],
    [CollectionModel.collection, (d) => ({
      hero: fixRef(d.hero as Ref),
      heroVideo: fixRef(d.heroVideo as Ref),
      looks: Array.isArray(d.looks) ? (d.looks as { image?: Ref }[]).map((l) => ({ ...l, image: fixRef(l.image) })) : d.looks,
    })],
    [MediaModel.collection, (d) => ({ url: fix(d.url), poster: fix(d.poster) })],
  ];
  for (const [raw, rebuild] of targets) {
    for (const d of (await raw.find().toArray()) as Doc[]) {
      const next = Object.fromEntries(Object.entries(rebuild(d)).filter(([k, v]) => v !== undefined && JSON.stringify(v) !== JSON.stringify(d[k])));
      if (!Object.keys(next).length) continue;
      n++;
      if (APPLY) await raw.updateOne({ _id: d._id }, { $set: next });
    }
  }
  if (n) changes.push(`urls: ${n} records point their media at ${base}/…`);
}

/* ------------------------------------------------- 0b Prefer the library */

/** "/images/VIOLET/DSC06377.jpg" and "…-dsc06377.jpg" are the same camera frame. */
const frame = (url: string) => url.toLowerCase().match(/(dsc\d{4,})\.(?:jpe?g|png|webp|avif)$/)?.[1];

/**
 * Storefront files (/images/…) exist only on the web server's disk. Where the
 * same camera frame was also uploaded to the media library (S3), references
 * point at the library copy instead, so every environment serves it from one
 * place. A product never lists the same photo twice. Frames that are not in
 * S3 keep their /images path; nothing is removed.
 */
async function preferLibrary() {
  let storage;
  try {
    storage = getStorage();
  } catch {
    return; // no S3 configured: nothing to prefer
  }
  const inS3 = new Map<string, string>();
  let token: string | undefined;
  do {
    const page = await storage.client.send(new ListObjectsV2Command({ Bucket: storage.bucket, Prefix: "media/", ContinuationToken: token }));
    for (const o of page.Contents ?? []) {
      const f = o.Key && frame(o.Key);
      if (f && !inS3.has(f)) inS3.set(f, publicUrlFor(o.Key!));
    }
    token = page.NextContinuationToken;
  } while (token);
  // Files brought in by import-images remember their original path.
  const bySource = new Map<string, string>();
  for (const m of await MediaModel.collection.find({ sourcePath: { $exists: true } }, { projection: { sourcePath: 1, url: 1 } }).toArray()) {
    bySource.set(String(m.sourcePath), String(m.url));
  }
  if (!inS3.size && !bySource.size) return;

  const swap = (url: unknown) => {
    if (typeof url !== "string" || !/^\/(images|videos)\//.test(url)) return url;
    const f = frame(url);
    return bySource.get(url) || (f && inS3.get(f)) || url;
  };
  const swapRef = <T extends { url?: unknown; media?: unknown } | null | undefined>(m: T): T => {
    if (!m || typeof m !== "object") return m;
    const url = swap(m.url);
    if (url === m.url) return m;
    const next = { ...m, url } as Record<string, unknown>;
    delete next.media; // re-linked to the library record of the S3 copy by the Library step
    return next as T;
  };
  const dedupe = (list: Ref[]) => [...new Map(list.map((m) => [m.url, m])).values()];

  let swapped = 0;
  const each = async (raw: typeof ProductModel.collection, label: (d: Doc) => string, rebuild: (d: Doc) => Record<string, unknown>) => {
    for (const d of (await raw.find().toArray()) as Doc[]) {
      const next = Object.fromEntries(Object.entries(rebuild(d)).filter(([k, v]) => v !== undefined && JSON.stringify(v) !== JSON.stringify(d[k])));
      if (!Object.keys(next).length) continue;
      swapped++;
      await change(`library: ${label(d)} now uses the S3 copy of its storefront photos`, () => raw.updateOne({ _id: d._id }, { $set: next }));
    }
  };
  await each(ProductModel.collection, (d) => str(d.name), (d) => ({ media: Array.isArray(d.media) ? dedupe((d.media as Ref[]).map(swapRef)) : d.media }));
  await each(CategoryModel.collection, (d) => `category ${str(d.name)}`, (d) => ({ image: d.image ? swapRef(d.image as Ref) : undefined }));
  await each(TermModel.collection, (d) => `${str(d.kind)} ${str(d.name)}`, (d) => ({ image: d.image ? swapRef(d.image as Ref) : undefined }));
  await each(CollectionModel.collection, (d) => `collection ${str(d.name)}`, (d) => ({
    hero: d.hero ? swapRef(d.hero as Ref) : undefined,
    looks: Array.isArray(d.looks) ? (d.looks as { image?: Ref }[]).map((l) => ({ ...l, image: swapRef(l.image) })) : undefined,
  }));
  // CMS pages: any server-disk photo path anywhere in a draft or published page.
  const walk = (v: unknown): unknown =>
    typeof v === "string" ? swap(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v;
  const cms = new Set<string>(Object.values(PageSlugEnum));
  await each(PageModel.collection, (d) => `page ${str(d.slug)}`, (d) =>
    cms.has(str(d.slug)) ? { draft: d.draft ? walk(d.draft) : undefined, published: d.published ? walk(d.published) : undefined } : {},
  );
  if (swapped) logger.info("Storefront photos found in the library", { frames: inS3.size });
}

/* ------------------------------------------------------------- 1 Media */

async function migrateMedia() {
  const raw = MediaModel.collection;
  const missing = { kind: { $exists: false } };
  const count = await raw.countDocuments(missing);
  if (!count) return;
  await change(`media: ${count} library files get kind (image/video), folder and tags`, async () => {
    await raw.updateMany({ ...missing, mimeType: /^video\// }, { $set: { kind: "video" } });
    await raw.updateMany(missing, { $set: { kind: "image" } });
    await raw.updateMany({ folder: { $exists: false } }, { $set: { folder: "" } });
    await raw.updateMany({ tags: { $exists: false } }, { $set: { tags: [] } });
  });
}

/* ------------------------------------------------------------- 2 Terms */

/** kind → (lower-case name or slug → id) */
const terms = new Map<TermKindEnum, Map<string, Id>>();

async function ensureTerm(kind: TermKindEnum, name: string, extra: Record<string, unknown> = {}, sortOrder = 0) {
  const slug = (extra.slug as string) ?? slugify(name);
  const index = terms.get(kind) ?? new Map<string, Id>();
  terms.set(kind, index);
  const existing = await TermModel.findOne({ kind, slug }).select("_id").lean().exec();
  const id = (existing?._id as Id | undefined) ?? new Types.ObjectId();
  if (!existing) {
    await change(`term: + ${kind} "${name}"`, () => TermModel.create({ _id: id, kind, name, slug, sortOrder, ...extra }));
  }
  index.set(slug, id);
  index.set(name.toLowerCase(), id);
  return id;
}

async function migrateTerms() {
  for (const [i, c] of seed.crafts.entries()) {
    await ensureTerm(TermKindEnum.CRAFT, c.name, { slug: c.slug, line: c.line, story: c.story, image: image(c.image) }, i + 1);
  }
  for (const [i, o] of seed.occasions.entries()) await ensureTerm(TermKindEnum.OCCASION, o, {}, i + 1);
  const fabrics = [...new Set(seed.pieces.flatMap((p) => p.fabrics))];
  for (const [i, f] of fabrics.entries()) await ensureTerm(TermKindEnum.FABRIC, f, {}, i + 1);
  const colours = [...new Set(seed.pieces.map((p) => p.colour).filter((c): c is string => Boolean(c)))];
  for (const [i, c] of colours.entries()) await ensureTerm(TermKindEnum.COLOUR, c, {}, i + 1);
  // Terms added in the Studio since are indexed too.
  for (const t of await TermModel.find().select("kind name slug").lean().exec()) {
    const index = terms.get(t.kind) ?? new Map<string, Id>();
    terms.set(t.kind, index);
    index.set(t.slug, t._id as Id);
    index.set(t.name.toLowerCase(), t._id as Id);
  }
}

const term = (kind: TermKindEnum, key?: string) => (key ? terms.get(kind)?.get(key.toLowerCase()) : undefined);

/* -------------------------------------------------------- 3 Categories */

/**
 * The house's categories, in order, all top-level. `from` lists older
 * categories (previous schema, or earlier versions of this migration) whose
 * products move in and whose records are reused or removed.
 */
const CATEGORY_PLAN = [
  { slug: "sarees", name: "Sarees", department: "women", seed: "sarees", from: ["saree"] },
  { slug: "lehengas", name: "Lehengas", department: "women", seed: "lehengas", from: ["lehenga"] },
  { slug: "dresses", name: "Dresses", department: "women", seed: "dresses-sets", from: ["dresses-sets", "dress"] },
  { slug: "kurta-sets", name: "Kurta Sets", department: "men", seed: null, from: ["kurta", "bundi-sets", "bundi", "indo-western", "bandhgalas", "bandhgala"] },
  { slug: "sherwani", name: "Sherwani", department: "men", seed: null, from: ["sherwanis"] },
] as const;

/** A product filed directly under the old "Menswear" goes by its garment type. */
const SHERWANI = /sherwani/i;
const FROM = new Map<string, string>(CATEGORY_PLAN.flatMap((c) => [[c.slug, c.slug] as const, ...c.from.map((f) => [f, c.slug] as const)]));
const REMOVABLE = new Set<string>([...CATEGORY_PLAN.flatMap((c) => c.from), "menswear"]);

const categories = new Map<string, Id>();

async function migrateCategories() {
  const raw = CategoryModel.collection;
  for (const [i, plan] of CATEGORY_PLAN.entries()) {
    const fromSeed = plan.seed ? seed.categories.find((c) => c.slug === plan.seed) : undefined;
    const garmentTypes = [
      ...new Set(
        seed.pieces
          .filter((p) => (plan.seed ? p.category === plan.seed : p.category === "menswear" && (plan.slug === "sherwani") === SHERWANI.test(p.garmentType)))
          .map((p) => p.garmentType),
      ),
    ];
    let existing = (await raw.findOne({ slug: plan.slug })) as Doc | null;

    // Not there yet: reuse the first older record (keeps its photo, description and products).
    if (!existing) {
      for (const old of plan.from) {
        const rec = (await raw.findOne({ slug: old })) as Doc | null;
        if (!rec) continue;
        await change(`category: "${str(rec.name)}" (/${old}) becomes "${plan.name}" (/${plan.slug})`, () =>
          raw.updateOne({ _id: rec._id }, { $set: { slug: plan.slug, name: plan.name, parent: null, department: plan.department, isActive: true, sortOrder: i + 1 } }),
        );
        existing = { ...rec, slug: plan.slug, name: plan.name, parent: null, department: plan.department };
        break;
      }
    }

    if (!existing) {
      const id = new Types.ObjectId();
      categories.set(plan.slug, id);
      await change(`category: + "${plan.name}" (/${plan.slug})`, () =>
        CategoryModel.create({
          _id: id,
          slug: plan.slug,
          name: plan.name,
          department: plan.department,
          description: fromSeed?.note ?? "",
          image: image(fromSeed?.image),
          garmentTypes,
          sortOrder: i + 1,
          isActive: true,
        }),
      );
      continue;
    }

    categories.set(plan.slug, existing._id as Id);
    const set: Record<string, unknown> = {};
    // Sitting under a category that is being removed (e.g. Menswear): becomes top-level.
    if (existing.parent) {
      const parent = (await raw.findOne({ _id: existing.parent as Id })) as Doc | null;
      if (!parent || REMOVABLE.has(str(parent.slug))) set.parent = null;
    }
    if (!existing.department) set.department = plan.department;
    // Only a case difference ("Kurta sets" → "Kurta Sets"); a real Studio rename is kept.
    if (str(existing.name) !== plan.name && str(existing.name).toLowerCase() === plan.name.toLowerCase()) set.name = plan.name;
    if (!existing.description && fromSeed?.note) set.description = fromSeed.note;
    if (!existing.image && fromSeed?.image) set.image = image(fromSeed.image);
    if (!(existing.garmentTypes as unknown[] | undefined)?.length && garmentTypes.length) set.garmentTypes = garmentTypes;
    if (Object.keys(set).length) {
      await change(`category: "${plan.name}" gets ${Object.keys(set).join(", ")}`, () => raw.updateOne({ _id: existing!._id }, { $set: set }));
    }
  }
}

/**
 * Folds older categories into the plan: moves their products (Menswear's by
 * garment type), makes any remaining children top-level, then removes them.
 * Categories created in the Studio under other names are never touched.
 */
async function pruneStarterCategories() {
  const raw = CategoryModel.collection;
  const old = ((await raw.find({ slug: { $in: [...REMOVABLE] } }).toArray()) as Doc[])
    // Never a record the plan uses (a renamed one keeps its old slug during a dry run).
    .filter((c) => !categories.has(str(c.slug)) && ![...categories.values()].some((id) => id.equals(c._id as Id)))
    // Children before their parents.
    .sort((a, b) => Number(Boolean(b.parent)) - Number(Boolean(a.parent)));
  for (const c of old) {
    const slug = str(c.slug);
    const products = (await ProductModel.collection.find({ category: c._id }).project({ _id: 1, name: 1, garmentType: 1 }).toArray()) as Doc[];
    const target = (p: Doc) => (slug === "menswear" ? (SHERWANI.test(`${str(p.garmentType)} ${str(p.name)}`) ? "sherwani" : "kurta-sets") : FROM.get(slug)!);
    const children = await raw.countDocuments({ parent: c._id });
    await change(
      `category: "${str(c.name)}" (/${slug}) removed${products.length ? `; ${products.map((p) => `${str(p.name)} → ${target(p)}`).join(", ")}` : ""}${children ? `; ${children} subcategories become top-level` : ""}`,
      async () => {
        for (const p of products) await ProductModel.collection.updateOne({ _id: p._id }, { $set: { category: categories.get(target(p)) } });
        await raw.updateMany({ parent: c._id }, { $set: { parent: null } });
        await raw.deleteOne({ _id: c._id });
      },
    );
  }
}

/* ---------------------------------------------------------- 4 Products */

const seedBySlug = new Map(seed.pieces.map((p) => [p.slug, p]));
const seedByCode = new Map(seed.pieces.map((p) => [p.code, p]));

/** Where a product belongs in the plan; a category outside the plan maps to itself (left alone). */
function placeProduct(categoryKey: string, garmentType: string, _legacy = true): { id?: Id; slug?: string } {
  const slug = categoryKey === "menswear" ? (SHERWANI.test(garmentType) ? "sherwani" : "kurta-sets") : (FROM.get(categoryKey) ?? categoryKey);
  return { id: categories.get(slug), slug };
}

/** Every term id that exists in this database (for spotting dangling references). */
const termIds = new Set<string>();

async function migrateProducts() {
  for (const t of await TermModel.find().select("_id").lean().exec()) termIds.add(String(t._id));
  const raw = ProductModel.collection;
  // Every category in the database, so one made in the Studio is recognised (and left alone).
  const byId = new Map((await CategoryModel.collection.find({}, { projection: { slug: 1 } }).toArray()).map((c) => [String(c._id), String(c.slug)]));
  const ops: AnyBulkWriteOperation[] = [];

  for (const p of (await raw.find().toArray()) as Doc[]) {
    const name = str(p.name);
    const s = seedByCode.get(str(p.code)) ?? seedBySlug.get(str(p.slug));
    const set: Record<string, unknown> = {};
    const notes: string[] = [];
    // Still on the previous schema: free-text category, images[] instead of media[].
    const legacy = !(p.category instanceof Types.ObjectId) || "images" in p || !Array.isArray(p.media);

    // Category: free text (old schema) → id; Menswear pieces → their subcategory.
    // An id that no longer exists here (data copied from another database) is
    // re-placed from the seed, or by the name for pieces outside the seed.
    const current = p.category instanceof Types.ObjectId ? byId.get(String(p.category)) : str(p.category).toLowerCase();
    const garment = str(p.garmentType) || s?.garmentType || "";
    const dangling = p.category instanceof Types.ObjectId && !current;
    const byName = /sherwani|kurta|bundi|indo[- ]?western|bandhgala/i.test(`${name} ${garment}`) ? "menswear" : "";
    const placed = placeProduct(current ?? s?.category ?? byName, garment || name.toLowerCase(), legacy || dangling);
    if (placed.id && !(p.category instanceof Types.ObjectId && placed.id.equals(p.category))) {
      set.category = placed.id;
      notes.push(`category → ${placed.slug}`);
    } else if (!placed.id && (dangling || !(p.category instanceof Types.ObjectId))) {
      set.category = categories.get("dresses-sets");
      set.status = ProductStatusEnum.DRAFT;
      notes.push(`unknown category "${current}" → dresses-sets, as a draft to review`);
    }
    if (!p.garmentType && garment) set.garmentType = garment;

    // Attribute ids that do not exist here are dropped and re-filled from the seed.
    const fields = [
      ["crafts", TermKindEnum.CRAFT, s?.crafts],
      ["occasions", TermKindEnum.OCCASION, s?.occasions],
      ["fabrics", TermKindEnum.FABRIC, s?.fabrics],
    ] as const;
    for (const [field, kind, fromSeed] of fields) {
      const ids = Array.isArray(p[field]) ? (p[field] as Id[]) : [];
      const valid = ids.filter((id) => termIds.has(String(id)));
      if (valid.length === ids.length) continue;
      const refill = (fromSeed ?? []).map((k) => term(kind, k)).filter((id): id is Id => Boolean(id));
      set[field] = [...new Map([...valid, ...refill].map((id) => [String(id), id])).values()];
      notes.push(`${field} re-linked`);
    }
    if (p.colour && !termIds.has(String(p.colour))) {
      set.colour = term(TermKindEnum.COLOUR, s?.colour) ?? null;
      notes.push("colour re-linked");
    }

    // Everything below converts old-schema products only; current ones are left as edited.
    if (!legacy) {
      if (Object.keys(set).length) {
        changes.push(`product: ${name} — ${notes.join(", ")}`);
        ops.push({ updateOne: { filter: { _id: p._id }, update: { $set: set } } });
      }
      continue;
    }

    // Status: published/active → active; inactive → draft.
    if (!set.status && !Object.values(ProductStatusEnum).includes(p.status as ProductStatusEnum)) {
      set.status = p.status === "published" ? ProductStatusEnum.ACTIVE : ProductStatusEnum.DRAFT;
      notes.push(`status ${String(p.status)} → ${String(set.status)}`);
    }
    if (!p.availability) set.availability = s?.status === "ready" ? AvailabilityEnum.READY : AvailabilityEnum.MADE_TO_ORDER;

    // Media: the product's own photos and film always lead, then the storefront
    // lookbook photos. Nothing is dropped and no URL appears twice. Own photos
    // missing from an existing media list (e.g. one an earlier seed filled
    // with lookbook photos only) are put back in front of it.
    {
      const images = (Array.isArray(p.images) ? (p.images as { url?: string; alt?: string; width?: number; height?: number }[]) : [])
        .filter((i) => i?.url)
        .map((i) => ({ url: i.url!, kind: "image", alt: i.alt ?? "", ...(i.width && { width: i.width }), ...(i.height && { height: i.height }) }));
      const video = str(p.video) ? [{ url: str(p.video), kind: "video", alt: "", ...(str(p.videoPoster) && { poster: str(p.videoPoster) }) }] : [];
      const own = [...images, ...video];
      const current = Array.isArray(p.media) ? (p.media as Ref[]) : [];

      if (!current.length) {
        const seen = new Set(own.map((m) => m.url));
        const lookbook = (s?.images ?? []).filter((url) => !seen.has(url)).map((url) => image(url)!);
        const media = [...own, ...lookbook];
        if (media.length) {
          set.media = media;
          notes.push(`${own.length} own + ${lookbook.length} storefront images`);
        }
      } else {
        const have = new Set(current.map((m) => m.url));
        const missing = own.filter((m) => !have.has(m.url));
        if (missing.length) {
          set.media = [...missing, ...current];
          notes.push(`${missing.length} own photo${missing.length > 1 ? "s" : ""} put back in front of ${current.length} storefront images`);
        }
      }
    }

    // Pricing: old blouse/dupatta add-on prices → add-ons; seed price options if none.
    if (!Array.isArray(p.addOns)) {
      const addOns = [
        ...(Number(p.blousePriceInr) > 0 ? [{ name: str(p.blouseName) || "Blouse", priceInr: Number(p.blousePriceInr) }] : []),
        ...(Number(p.dupattaPriceInr) > 0 ? [{ name: str(p.dupattaName) || "Dupatta", priceInr: Number(p.dupattaPriceInr) }] : []),
      ];
      set.addOns = addOns.length ? addOns : (s?.addOns ?? []).map((a) => ({ name: a.name, priceInr: a.price }));
    }
    if (!Array.isArray(p.priceOptions)) set.priceOptions = (s?.priceOptions ?? []).map((o) => ({ label: o.label, priceInr: o.price }));
    if (!p.sizing) set.sizing = { enabled: true, allowCustom: true, stock: PRODUCT_SIZE_LABELS.map((size) => ({ size, quantity: 1 })) };

    // Tags: old free-text craft → craft term; fill empty lists from the seed.
    const empty = (k: string) => !Array.isArray(p[k]) || !(p[k] as unknown[]).length;
    if (empty("crafts")) {
      const ids = [...new Set([term(TermKindEnum.CRAFT, str(p.craft)), ...(s?.crafts ?? []).map((c) => term(TermKindEnum.CRAFT, c))].filter(Boolean).map(String))];
      if (ids.length) set.crafts = ids.map((id) => new Types.ObjectId(id));
    }
    if (empty("occasions") && s?.occasions.length) set.occasions = s.occasions.map((o) => term(TermKindEnum.OCCASION, o)).filter(Boolean);
    if (empty("fabrics") && s?.fabrics.length) set.fabrics = s.fabrics.map((f) => term(TermKindEnum.FABRIC, f)).filter(Boolean);
    if (!p.colour && s?.colour) set.colour = term(TermKindEnum.COLOUR, s.colour);
    if (!p.code && s?.code && !(await raw.findOne({ code: s.code, _id: { $ne: p._id } }))) set.code = s.code;
    if (p.newArrival === undefined) set.newArrival = Boolean(s?.isNew ?? p.featured);
    if (p.sortOrder === undefined) set.sortOrder = s ? seed.pieces.indexOf(s) + 1 : 0;
    if (!Array.isArray(p.details)) set.details = [];

    if (Object.keys(set).length) {
      changes.push(`product: ${name} — ${notes.join(", ") || "fill new fields"}`);
      ops.push({ updateOne: { filter: { _id: p._id }, update: { $set: set } } });
    }
  }
  if (APPLY && ops.length) await raw.bulkWrite(ops as never);

  // Seed pieces that are not in the database at all (fresh installs).
  for (const [i, s] of seed.pieces.entries()) {
    if (await raw.findOne({ $or: [{ code: s.code }, { slug: s.slug }] })) continue;
    const placed = placeProduct(s.category, s.garmentType);
    await change(`product: + ${s.name} (from the seed)`, () =>
      ProductModel.create({
        code: s.code,
        slug: s.slug,
        name: s.name,
        category: placed.id,
        garmentType: s.garmentType,
        status: ProductStatusEnum.ACTIVE,
        availability: s.status === "ready" ? AvailabilityEnum.READY : AvailabilityEnum.MADE_TO_ORDER,
        priceInr: s.price,
        description: s.description,
        media: s.images.map((url) => image(url)),
        crafts: s.crafts.map((c) => term(TermKindEnum.CRAFT, c)).filter(Boolean),
        occasions: s.occasions.map((o) => term(TermKindEnum.OCCASION, o)).filter(Boolean),
        fabrics: s.fabrics.map((f) => term(TermKindEnum.FABRIC, f)).filter(Boolean),
        colour: term(TermKindEnum.COLOUR, s.colour),
        priceOptions: s.priceOptions.map((o) => ({ label: o.label, priceInr: o.price })),
        addOns: s.addOns.map((a) => ({ name: a.name, priceInr: a.price })),
        newArrival: s.isNew,
        sortOrder: i + 1,
      }),
    );
  }
}

/* ------------------------------------------------------- 5 Collections */

/**
 * Collections are created only in the Studio; the migration never adds any.
 * It only removes product references that no longer exist (e.g. data copied
 * from another database), so a collection never lists a missing product.
 */
async function migrateCollections() {
  const productIds = new Set((await ProductModel.collection.find({}, { projection: { _id: 1 } }).toArray()).map((p) => String(p._id)));
  for (const c of (await CollectionModel.collection.find().toArray()) as Doc[]) {
    const ids = Array.isArray(c.products) ? (c.products as Id[]) : [];
    const looks = Array.isArray(c.looks) ? (c.looks as { product?: Id | null }[]) : [];
    const products = ids.filter((id) => productIds.has(String(id)));
    const fixedLooks = looks.map((l) => (l.product && !productIds.has(String(l.product)) ? { ...l, product: null } : l));
    if (products.length === ids.length && JSON.stringify(fixedLooks) === JSON.stringify(looks)) continue;
    await change(`collection: ${str(c.name)} — ${ids.length - products.length} missing product references removed`, () =>
      CollectionModel.collection.updateOne({ _id: c._id }, { $set: { products, looks: fixedLooks } }),
    );
  }
}

/* ------------------------------------------------------------- 7 Pages */

const hasSections = (c: unknown) => Boolean(c && typeof c === "object" && Array.isArray((c as { sections?: unknown }).sections));

async function migratePages() {
  const slugs = new Set<string>(Object.values(PageSlugEnum));
  for (const page of (await PageModel.collection.find().toArray()) as Doc[]) {
    const slug = str(page.slug);
    if (!slugs.has(slug) || hasSections(page.draft) || hasSections(page.published)) continue;

    let next: Record<string, unknown> = { draft: { sections: [] }, published: null };
    if (slug === PageSlugEnum.SITE) {
      const old = ((page.published ?? page.draft) as { contact?: Record<string, string> } | null)?.contact ?? {};
      const site = {
        sections: [
          {
            id: "announcement-1",
            type: "announcement",
            enabled: true,
            settings: {},
            blocks: [
              { id: "message-1", type: "message", settings: { text: "Complimentary shipping across India" } },
              { id: "message-2", type: "message", settings: { text: "Book a sitting", href: "/appointments" } },
            ],
          },
          {
            id: "contact-1",
            type: "contact",
            enabled: true,
            settings: { whatsapp: old.whatsapp ?? "", phone: old.phone ?? "", email: old.email ?? "", instagram: "" },
            blocks: [],
          },
        ],
      };
      next = { draft: site, published: site, publishedAt: new Date() };
    }
    await change(`page: ${slug} — old content kept under "legacy"${slug === "site" ? ", contact details carried over and published" : ", uses defaults until published"}`, () =>
      PageModel.collection.updateOne(
        { _id: page._id },
        { $set: { ...next, legacy: { draft: page.draft, published: page.published, publishedAt: page.publishedAt } } },
      ),
    );
  }
}

/* ----------------------------------------------------------- 6 Library */

const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

/** Alt text that is just a camera or file name ("DSC05215", "image") is replaced by the piece's name. */
const isFileName = (alt: string) => !alt.trim() || /^(dsc|img|image|screenshot|photo)[\s_-]*\d*/i.test(alt.trim()) || /\.\w{3,4}$/.test(alt.trim());

type Ref = { media?: Id; url: string; kind?: string; alt?: string; poster?: string };
type Owner = { name: string; folder: string; tags: string[] };

/** url → library record id, built up as records are found or registered. */
const library = new Map<string, Id>();

/**
 * Finds the library record for an image (by URL) or registers a storefront
 * file (/images/…) in place, then names it after the product or category.
 * Returns the ref with its library id and alt text filled in.
 */
async function linkRef(ref: Ref, owner: Owner, position: number): Promise<Ref> {
  if (!ref?.url) return ref;
  const raw = MediaModel.collection;
  const label = position > 0 ? `${owner.name} · ${position + 1}` : owner.name;
  // A media id that does not exist here (copied data) is ignored and re-resolved by URL.
  let id = library.get(ref.url) ?? (ref.media && (await raw.findOne({ _id: ref.media }, { projection: { _id: 1 } })) ? ref.media : undefined);

  if (!id) {
    const found = (await raw.findOne({ url: ref.url }, { projection: { _id: 1 } })) as Doc | null;
    id = found?._id;
  }
  if (!id) {
    // A storefront file (frontend/public/images): registered where it is, nothing copied.
    const ext = (ref.url.split("?")[0] ?? "").split(".").pop()?.toLowerCase() ?? "";
    const kind = ref.kind === "video" || MIME[ext]?.startsWith("video/") ? "video" : "image";
    const newId = new Types.ObjectId();
    await change(`files: + "${label}" (${ref.url})`, () =>
      raw.insertOne({
        _id: newId,
        // S3 files keep their storage key (so Files can delete them); storefront files are marked site:.
        key: PROXY.test(ref.url) ? decodeURIComponent(ref.url.replace(PROXY, "")) : `site:${ref.url}`,
        url: ref.url,
        kind,
        originalName: decodeURIComponent(ref.url.split("/").pop() ?? ref.url),
        mimeType: MIME[ext] ?? (kind === "video" ? "video/mp4" : "image/jpeg"),
        size: 0,
        alt: label,
        folder: owner.folder,
        tags: owner.tags,
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    );
    id = newId;
  } else {
    // An existing record: give it the piece's name and folder only where it has none.
    const rec = (await raw.findOne({ _id: id })) as Doc | null;
    if (rec) {
      const set: Record<string, unknown> = {};
      if (isFileName(str(rec.alt))) set.alt = label;
      if (!str(rec.folder)) set.folder = owner.folder;
      const tags = [...new Set([...((rec.tags as string[]) ?? []), ...owner.tags])];
      if (tags.length !== ((rec.tags as string[]) ?? []).length) set.tags = tags;
      if (Object.keys(set).length) {
        await change(`files: name "${str(rec.originalName) || ref.url}" → "${str(set.alt ?? rec.alt)}"`, () => raw.updateOne({ _id: id }, { $set: set }));
      }
    }
  }
  library.set(ref.url, id);
  return { ...ref, media: id, alt: isFileName(str(ref.alt)) ? label : ref.alt };
}

const sameRefs = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * Every image and film used by the catalogue gets a Files record, linked
 * from where it is used and named after that product, category, craft or
 * collection. No file is removed, moved or re-uploaded.
 */
async function linkLibrary() {
  const catSlug = new Map((await CategoryModel.find().select("slug").lean().exec()).map((c) => [String(c._id), c.slug]));

  const products = ProductModel.collection;
  for (const p of (await products.find().toArray()) as Doc[]) {
    const media = Array.isArray(p.media) ? (p.media as Ref[]) : [];
    if (!media.length) continue;
    const owner = { name: str(p.name), folder: `products/${str(p.slug)}`, tags: [str(p.slug), catSlug.get(String(p.category)) ?? ""].filter(Boolean) };
    // One at a time, so a photo used twice is registered once.
    const linked: Ref[] = [];
    for (const [i, m] of media.entries()) linked.push(await linkRef(m, owner, i));
    if (!sameRefs(linked, media)) await change(`product: ${owner.name} — ${linked.length} files linked`, () => products.updateOne({ _id: p._id }, { $set: { media: linked } }));
  }

  for (const [model, folder, noun] of [[CategoryModel, "categories", "category"], [TermModel, "crafts", "craft"]] as const) {
    const raw = model.collection;
    for (const c of (await raw.find({ "image.url": { $exists: true } }).toArray()) as Doc[]) {
      const owner = { name: str(c.name), folder: `${folder}/${str(c.slug)}`, tags: [str(c.slug)] };
      const linked = await linkRef(c.image as Ref, owner, 0);
      if (!sameRefs(linked, c.image)) await change(`${noun}: ${owner.name} — image linked`, () => raw.updateOne({ _id: c._id }, { $set: { image: linked } }));
    }
  }

  const collections = CollectionModel.collection;
  for (const c of (await collections.find().toArray()) as Doc[]) {
    const owner = { name: str(c.name), folder: `collections/${str(c.slug)}`, tags: [str(c.slug)] };
    const set: Record<string, unknown> = {};
    for (const k of ["hero", "heroVideo"] as const) {
      if ((c[k] as Ref | undefined)?.url) {
        const linked = await linkRef(c[k] as Ref, { ...owner, name: k === "hero" ? owner.name : `${owner.name} film` }, 0);
        if (!sameRefs(linked, c[k])) set[k] = linked;
      }
    }
    const looks = Array.isArray(c.looks) ? (c.looks as { image?: Ref }[]) : [];
    const linkedLooks: { image?: Ref }[] = [];
    for (const [i, l] of looks.entries()) {
      linkedLooks.push(l.image?.url ? { ...l, image: await linkRef(l.image, { ...owner, name: `${owner.name} look` }, i) } : l);
    }
    if (!sameRefs(linkedLooks, looks)) set.looks = linkedLooks;
    if (Object.keys(set).length) await change(`collection: ${owner.name} — files linked`, () => collections.updateOne({ _id: c._id }, { $set: set }));
  }
}

/* ------------------------------------------------------- 8 Page content */

/**
 * Publishes the launch content (src/seed/pages.json) for pages that have none
 * yet: never saved, or emptied when old content was moved aside. A page
 * anyone has saved or published in the Studio is left alone.
 */
async function migratePageContent() {
  const raw = PageModel.collection;
  for (const [slug, content] of Object.entries(seedPages as Record<string, { sections: unknown[] }>)) {
    const page = (await raw.findOne({ slug })) as Doc | null;
    const draftEmpty = !hasSections(page?.draft) || !((page?.draft as { sections: unknown[] }).sections.length);
    if (page && (!draftEmpty || hasSections(page.published))) continue;
    await change(`page: ${slug} — launch content published (${content.sections.length} sections)`, () =>
      raw.updateOne(
        { slug },
        { $set: { draft: content, published: content, publishedAt: new Date(), updatedAt: new Date() }, $setOnInsert: { slug, createdAt: new Date() } },
        { upsert: true },
      ),
    );
  }
}

/* --------------------------------------------------------------- main */

async function main() {
  await connectMongo();
  logger.info(APPLY ? "Migrating (applying changes)…" : "Dry run: nothing will be written. Re-run with --apply.");

  await rebaseUrls();
  await migrateMedia();
  await migrateTerms();
  await migrateCategories();
  await migrateProducts();
  await pruneStarterCategories();
  await migrateCollections();
  await migratePages();
  await migratePageContent();
  await preferLibrary();
  await linkLibrary();

  console.log(changes.length ? `\n${changes.map((c) => `  • ${c}`).join("\n")}\n` : "\n  Already up to date.\n");
  if (APPLY && changes.length) {
    await revalidateStorefront("catalogue", ...Object.values(PageSlugEnum).map((s) => `page:${s}`));
    logger.info("Migration applied", { changes: changes.length });
  } else if (changes.length) {
    logger.info("Dry run complete", { changes: changes.length });
  }
}

main()
  .catch((error) => {
    logger.error("Migration failed", { error: error instanceof Error ? (error.stack ?? error.message) : error });
    process.exitCode = 1;
  })
  .finally(() => disconnectMongo());
