type Priced = { priceInr?: number; salePriceInr?: number };

/** The sale price of a product or of one of its options; 0 unless the product is on sale and it is lower than the price. */
export function salePriceOf(onSale: boolean | undefined, { priceInr = 0, salePriceInr = 0 }: Priced): number {
  return onSale && salePriceInr > 0 && salePriceInr < priceInr ? salePriceInr : 0;
}

/** What the customer pays. */
export const sellingPrice = (onSale: boolean | undefined, item: Priced): number => salePriceOf(onSale, item) || item.priceInr || 0;

/** Why these sale prices can't be saved, or null. */
export function saleProblem(product: Priced & { onSale?: boolean; priceOptions?: (Priced & { label: string })[] }): string | null {
  if (!product.onSale) return null;
  const high = (p: Priced) => (p.salePriceInr ?? 0) > 0 && (p.salePriceInr ?? 0) >= (p.priceInr ?? 0);
  if (high(product)) return "The sale price must be lower than the price.";
  const option = product.priceOptions?.find(high);
  return option ? `The sale price of "${option.label}" must be lower than its price.` : null;
}
