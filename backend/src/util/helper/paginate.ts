import { trusted, Types, type FilterQuery, type Model, type PopulateOptions, type SortOrder } from "mongoose";
import CustomError from "./customError.js";
import config from "../../config/index.js";
import type { IPaginated, IPaginationMeta } from "../interface/common.interface.js";

export type PaginateOptions<T> = {
  filter?: FilterQuery<T>;
  sort?: Record<string, SortOrder>;
  page?: number;
  limit?: number;
  populate?: PopulateOptions | PopulateOptions[];
};

export function paginationMeta(page: number, limit: number, total: number): IPaginationMeta {
  return { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) };
}

/** One page of a collection plus its meta; list endpoints share this. */
export async function paginate<T>(
  model: Model<T>,
  {
    filter = {},
    sort = { createdAt: -1 },
    page = 1,
    limit = config.commonConfig.pageSize,
    populate,
  }: PaginateOptions<T> = {},
): Promise<IPaginated<T>> {
  let query = model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit);
  if (populate) query = query.populate(populate);

  const [items, total] = await Promise.all([query.exec(), model.countDocuments(filter).exec()]);
  return { items: items as T[], meta: paginationMeta(page, limit, total) };
}

/* ------------------------------------------------------------- cursors */

export type CursorMeta = {
  limit: number;
  total: number;
  /** Pass as `after` for the next page; null on the last page. */
  nextCursor: string | null;
  /** Pass as `before` for the previous page; null on the first page. */
  prevCursor: string | null;
};

export type CursorPage<T> = { items: T[]; meta: CursorMeta };

type Keyed = { _id: unknown; updatedAt?: Date; createdAt?: Date };
/** The date a list is ordered by. */
type SortKey = "updatedAt" | "createdAt";

/** Opaque cursor: the sort key of one row, base64url-encoded. */
const encode = (row: Keyed, by: SortKey) => Buffer.from(`${row[by]?.toISOString() ?? ""}|${String(row._id)}`).toString("base64url");

function decode(cursor: string): { at: Date; id: string } {
  const [at, id] = Buffer.from(cursor, "base64url").toString("utf8").split("|");
  const date = new Date(at ?? "");
  if (!id || !/^[a-f0-9]{24}$/i.test(id) || Number.isNaN(date.getTime())) {
    throw new CustomError("Invalid cursor");
  }
  return { at: date, id };
}

/**
 * Keyset pagination, newest first by `updatedAt` (or `by`) then `_id` (a stable
 * tiebreak). Cheap at any depth, unlike skip(); `after` moves forward,
 * `before` moves back. The total still counts the whole filter.
 */
export async function cursorPaginate<T extends Keyed>(
  model: Model<T>,
  {
    filter = {},
    limit = config.commonConfig.pageSize,
    after,
    before,
    by = "updatedAt",
    populate,
  }: { filter?: FilterQuery<T>; limit?: number; after?: string; before?: string; by?: SortKey; populate?: PopulateOptions | PopulateOptions[] },
): Promise<CursorPage<T>> {
  const cursor = after ? decode(after) : before ? decode(before) : null;
  const back = Boolean(before && !after);
  const op = back ? "$gt" : "$lt";

  // (date, _id) strictly past the cursor, in the travel direction.
  const keyset = cursor
    ? {
        $or: [
          { [by]: trusted({ [op]: cursor.at }) },
          { [by]: cursor.at, _id: trusted({ [op]: new Types.ObjectId(cursor.id) }) },
        ],
      }
    : null;
  const query = (keyset ? { $and: [filter, keyset] } : filter) as FilterQuery<T>;
  const dir: SortOrder = back ? 1 : -1;

  // Fetch one extra row to know whether another page exists in this direction.
  let find = model.find(query).sort({ [by]: dir, _id: dir }).limit(limit + 1);
  if (populate) find = find.populate(populate);
  const [rows, total] = await Promise.all([find.exec(), model.countDocuments(filter).exec()]);

  const more = rows.length > limit;
  const page = rows.slice(0, limit);
  if (back) page.reverse();

  const first = page[0];
  const last = page.at(-1);
  return {
    items: page,
    meta: {
      limit,
      total,
      nextCursor: last && (back ? Boolean(cursor) : more) ? encode(last, by) : null,
      prevCursor: first && (back ? more : Boolean(cursor)) ? encode(first, by) : null,
    },
  };
}
