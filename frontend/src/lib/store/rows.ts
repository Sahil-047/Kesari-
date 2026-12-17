/**
 * How many tiles sit on each desktop row: four, then three, repeating.
 * The last rows shift so no tile is ever left alone beside an empty space.
 */
export function rowSizes(count: number): number[] {
  const rows: number[] = [];
  for (let left = count, next = 4; left > 0; next = next === 4 ? 3 : 4) {
    let size = Math.min(next, left);
    if (left - size === 1) size = next === 4 ? 3 : left;
    rows.push(size);
    left -= size;
  }
  return rows;
}

/** The desktop span, shape and photo width of a tile on a row of 1 to 4. */
export const DESKTOP: Record<number, { tile: string; width: string }> = {
  1: { tile: "lg:col-span-12 lg:aspect-[4/5]", width: "94vw" },
  2: { tile: "lg:col-span-6 lg:aspect-[4/5]", width: "94vw" },
  3: { tile: "lg:col-span-4 lg:aspect-[3/4]", width: "66vw" },
  4: { tile: "lg:col-span-3 lg:aspect-[2/3]", width: "56vw" },
};

/** Each tile's row size, in order. */
export const rowOf = (count: number) => rowSizes(count).flatMap((size) => Array<number>(size).fill(size));
