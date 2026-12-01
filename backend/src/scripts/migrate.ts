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
 *   5 Collections from the seed (only missing ones)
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

/** Menswear subcategories, and which garment types belong in each. */
const MENSWEAR_SUBS = [
  { slug: "sherwanis", name: "Sherwanis", match: /sherwani/, note: "Raw silk sherwanis for the groom and his closest." },
  { slug: "indo-western", name: "Indo-western", match: /indo[- ]?western/, note: "Indo-western sets cut close, worked by hand." },
  { slug: "bundi-sets", name: "Bundi sets", match: /bundi/, note: "Bundis over dupion kurtas and trousers." },
  { slug: "kurta-sets", name: "Kurta sets", match: /kurta/, note: "Dupion kurtas with trousers, for the days around the wedding." },
  { slug: "bandhgalas", name: "Bandhgalas", match: /bandhgala|jodhpuri/, note: "Closed-neck bandhgalas in raw silk." },
] as const;

/** Old starter categories (free text on the previous schema) → their new home. */
const LEGACY_CATEGORY: Record<string, string> = {
  lehenga: "lehengas",
  saree: "sarees",
  dress: "dresses-sets",
  sherwani: "sherwanis",
  kurta: "kurta-sets",
  bandhgala: "bandhgalas",
  bundi: "bundi-sets",
  menswear: "menswear",
};

const categories = new Map<string, Id>();
/** Subcategories created by this run: only then are existing Menswear pieces moved into them. */
const createdSubs = new Set<string>();

async function ensureCategory(slug: string, fields: Record<string, unknown>) {
  const existing = await CategoryModel.findOne({ slug }).select("_id parent").lean().exec();
  if (existing) {
    categories.set(slug, existing._id as Id);
    // A starter category that should now be a subcategory gets its parent.
    if (fields.parent && !existing.parent) {
      await change(`category: "${slug}" now sits under its parent`, () =>
        CategoryModel.updateOne({ _id: existing._id }, { $set: { parent: fields.parent, name: fields.name, department: fields.department, isActive: true } }).exec(),
      );
    }
    return existing._id as Id;
  }
  const id = new Types.ObjectId();
  categories.set(slug, id);
  if (fields.parent) createdSubs.add(slug);
  await change(`category: + "${fields.name}" (/${slug})${fields.parent ? " as a subcategory" : ""}`, () =>
    CategoryModel.create({ _id: id, slug, isActive: true, ...fields }),
  );
  return id;
}

async function migrateCategories() {
  for (const [i, c] of seed.categories.entries()) {
    const garmentTypes = [...new Set(seed.pieces.filter((p) => p.category === c.slug).map((p) => p.garmentType))];
    await ensureCategory(c.slug, { name: c.label, department: c.gender, description: c.note, image: image(c.image), garmentTypes, sortOrder: i + 1 });
  }
  const menswear = categories.get("menswear")!;
  for (const [i, s] of MENSWEAR_SUBS.entries()) {
    const garmentTypes = [...new Set(seed.pieces.map((p) => p.garmentType).filter((g) => s.match.test(g)))];
    // "sherwanis" may exist as the old starter "sherwani": reuse that record.
    const legacySlug = Object.entries(LEGACY_CATEGORY).find(([, to]) => to === s.slug)?.[0];
    const legacy = legacySlug ? await CategoryModel.findOne({ slug: legacySlug, parent: null }).select("_id").lean().exec() : null;
    if (legacy && !(await CategoryModel.exists({ slug: s.slug }))) {
      await change(`category: starter "${legacySlug}" becomes Menswear › ${s.name}`, () =>
        CategoryModel.updateOne(
          { _id: legacy._id },
          { $set: { slug: s.slug, name: s.name, parent: menswear, department: "men", description: s.note, garmentTypes, sortOrder: i + 1, isActive: true } },
        ).exec(),
      );
      categories.set(s.slug, legacy._id as Id);
      createdSubs.add(s.slug);
      continue;
    }
    await ensureCategory(s.slug, { name: s.name, parent: menswear, department: "men", description: s.note, garmentTypes, sortOrder: i + 1 });
  }
}

/** Removes starter categories left empty once their products have moved. */
async function pruneStarterCategories() {
  for (const [from, to] of Object.entries(LEGACY_CATEGORY)) {
    if (from === to) continue;
    const old = await CategoryModel.findOne({ slug: from }).select("_id").lean().exec();
    if (!old || (old._id as Id).equals(categories.get(to)!)) continue;
    const moved = await ProductModel.collection.countDocuments({ category: old._id });
    await change(`category: merge starter "${from}" into "${to}"${moved ? ` (${moved} products moved)` : ""}, then remove it`, async () => {
      await ProductModel.collection.updateMany({ category: old._id }, { $set: { category: categories.get(to) } });
      await CategoryModel.deleteOne({ _id: old._id }).exec();
    });
  }
}

/* ---------------------------------------------------------- 4 Products */

const seedBySlug = new Map(seed.pieces.map((p) => [p.slug, p]));
const seedByCode = new Map(seed.pieces.map((p) => [p.code, p]));

/**
 * Where a product belongs: its own category, or a Menswear subcategory by
 * garment type (old-schema products always; others only when that
 * subcategory is new, so a later Studio choice is never undone).
 */
function placeProduct(categoryKey: string, garmentType: string, legacy = true): { id?: Id; slug?: string } {
  const slug = LEGACY_CATEGORY[categoryKey] ?? categoryKey;
  if (slug === "menswear") {
    const sub = MENSWEAR_SUBS.find((s) => s.match.test(garmentType) && (legacy || createdSubs.has(s.slug)));
    if (sub) return { id: categories.get(sub.slug), slug: sub.slug };
  }
  return { id: categories.get(slug), slug };
}

async function migrateProducts() {
  const raw = ProductModel.collection;
  const byId = new Map([...categories.entries()].map(([slug, id]) => [String(id), slug]));
  const ops: AnyBulkWriteOperation[] = [];

  for (const p of (await raw.find().toArray()) as Doc[]) {
    const name = str(p.name);
    const s = seedByCode.get(str(p.code)) ?? seedBySlug.get(str(p.slug));
    const set: Record<string, unknown> = {};
    const notes: string[] = [];
    // Still on the previous schema: free-text category, images[] instead of media[].
    const legacy = !(p.category instanceof Types.ObjectId) || "images" in p || !Array.isArray(p.media);

    // Category: free text (old schema) → id; Menswear pieces → their subcategory.
    const current = p.category instanceof Types.ObjectId ? byId.get(String(p.category)) : str(p.category).toLowerCase();
    const garment = str(p.garmentType) || s?.garmentType || "";
    const placed = placeProduct(current ?? s?.category ?? "", garment, legacy);
    if (placed.id && !(p.category instanceof Types.ObjectId && placed.id.equals(p.category))) {
      set.category = placed.id;
      notes.push(`category → ${placed.slug}`);
    } else if (!placed.id && !(p.category instanceof Types.ObjectId)) {
      set.category = categories.get("dresses-sets");
      set.status = ProductStatusEnum.DRAFT;
      notes.push(`unknown category "${current}" → dresses-sets, as a draft to review`);
    }
    if (!p.garmentType && garment) set.garmentType = garment;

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

async function migrateCollections() {
  const productId = async (slug: string) => (await ProductModel.collection.findOne({ slug }, { projection: { _id: 1 } }))?._id;
  for (const [i, c] of seed.collections.entries()) {
    if (await CollectionModel.exists({ slug: c.slug })) continue;
    const products = (await Promise.all(seed.pieces.filter((p) => p.collection === c.slug).map((p) => productId(p.slug)))).filter(Boolean);
    const looks = await Promise.all(c.looks.map(async (l) => ({ image: image(l.image), product: await productId(l.piece) })));
    await change(`collection: + ${c.name} (${products.length} products)`, () =>
      CollectionModel.create({
        name: c.name,
        slug: c.slug,
        eyebrow: c.eyebrow,
        note: c.note,
        story: c.collectionNote,
        hero: image(c.hero),
        ...("heroVideo" in c && c.heroVideo ? { heroVideo: { url: c.heroVideo, kind: "video", alt: "" } } : {}),
        craft: term(TermKindEnum.CRAFT, c.craft),
        looks,
        products,
        sortOrder: i + 1,
      }),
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
  let id = ref.media ?? library.get(ref.url);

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
        key: `site:${ref.url}`,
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

/* --------------------------------------------------------------- main */

async function main() {
  await connectMongo();
  logger.info(APPLY ? "Migrating (applying changes)…" : "Dry run: nothing will be written. Re-run with --apply.");

  await migrateMedia();
  await migrateTerms();
  await migrateCategories();
  await migrateProducts();
  await pruneStarterCategories();
  await migrateCollections();
  await linkLibrary();
  await migratePages();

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
