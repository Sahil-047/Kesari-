import type { Document, Types } from "mongoose";
import type { COLLECTION_MENUS, DepartmentEnum, MediaKindEnum, TermKindEnum, VIDEO_FOCUS } from "../enum/catalogue.enum.js";
import type { AvailabilityEnum, ProductSizeLabel, ProductStatusEnum } from "../enum/product.enum.js";

/** A pointer into the media library, with a snapshot for fast reads. */
export interface IMediaRef {
  media?: Types.ObjectId;
  url: string;
  kind: `${MediaKindEnum}`;
  alt?: string;
  width?: number;
  height?: number;
  poster?: string;
  /** The part of the photo to show, in percent; `ratio` is its width over its height. */
  crop?: { x: number; y: number; width: number; height: number; ratio: number };
}

export interface ISeo {
  title?: string;
  description?: string;
}

/**
 * Master data, step 1: every product belongs to exactly one category.
 * Two levels: a top-level category (Menswear) may have subcategories
 * (Sherwanis, Kurta sets); products can sit at either level.
 */
export interface ICategory extends Document {
  name: string;
  slug: string;
  parent?: Types.ObjectId | null;
  department: DepartmentEnum;
  description: string;
  image?: IMediaRef;
  video?: IMediaRef;
  videoFocus?: (typeof VIDEO_FOCUS)[number];
  sortOrder: number;
  isActive: boolean;
  seo?: ISeo;
  createdAt: Date;
  updatedAt: Date;
}

/** Crafts, occasions, colours and fabrics: one model, told apart by `kind`. */
export interface ITerm extends Document {
  kind: TermKindEnum;
  name: string;
  slug: string;
  /** Crafts: a one-line summary and a longer story for the craft page. */
  line?: string;
  story?: string;
  image?: IMediaRef;
  /** Colours: a swatch for filters. */
  swatch?: string;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

/** One heading of the shop's filters, with the product tags offered under it. */
export interface IShopFilter {
  name: string;
  tags: string[];
}

export interface IShopFilters {
  _id: string;
  filters: IShopFilter[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ILook {
  image: IMediaRef;
  product?: Types.ObjectId;
  caption?: string;
}

/** An editorial edit of products with its own landing page. */
export interface ICollection extends Document {
  name: string;
  slug: string;
  eyebrow: string;
  note: string;
  story: string;
  hero?: IMediaRef;
  heroVideo?: IMediaRef;
  craft?: Types.ObjectId;
  looks: ILook[];
  /** Hand-ordered products; the landing page shows them in this order. */
  products: Types.ObjectId[];
  /** The menus that list it; none keeps it out of them all. */
  menus: (typeof COLLECTION_MENUS)[number][];
  /** Has a link of its own in the navbar, e.g. a sale. */
  inNavbar: boolean;
  isActive: boolean;
  sortOrder: number;
  seo?: ISeo;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPriceOption {
  label: string;
  priceInr: number;
  salePriceInr?: number;
}

export interface IAddOn {
  name: string;
  priceInr: number;
}

export interface IProductSizeStock {
  size: ProductSizeLabel;
  quantity: number;
}

export interface IProductSizing {
  enabled: boolean;
  allowCustom: boolean;
  stock: IProductSizeStock[];
}

/** A piece, added under a category and tagged with master terms. */
export interface IProduct extends Document {
  code?: string;
  slug: string;
  name: string;
  category: Types.ObjectId;
  garmentType: string;
  status: ProductStatusEnum;
  availability: AvailabilityEnum | null;
  priceInr: number;
  /** The sale prices, its own and its options', count only while this is on. */
  onSale: boolean;
  salePriceInr: number;
  description: string;
  craftsmanship: string;
  details: string[];
  /** Images and videos in display order; the first image is the cover. */
  media: IMediaRef[];
  tags: string[];
  crafts: Types.ObjectId[];
  occasions: Types.ObjectId[];
  fabrics: Types.ObjectId[];
  colour?: Types.ObjectId;
  priceOptions: IPriceOption[];
  addOns: IAddOn[];
  sizing: IProductSizing;
  /** Shown in What's New. */
  newArrival: boolean;
  sortOrder: number;
  seo?: ISeo;
  createdAt: Date;
  updatedAt: Date;
}
